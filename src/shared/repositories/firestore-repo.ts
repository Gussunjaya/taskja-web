import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  writeBatch,
  type DocumentData,
  type Firestore,
  type QuerySnapshot,
} from 'firebase/firestore'
import { z } from 'zod'
import { habitLogId, habitLogSchema } from '@/features/habits/habit-log-schema'
import type { HabitLog } from '@/features/habits/habit-log-schema'
import { habitDraftSchema, habitSchema } from '@/features/habits/habit-schema'
import type { Habit, HabitDraft, HabitPatch } from '@/features/habits/habit-schema'
import { applyCheckIn, applyUndoCheckIn } from '@/features/habits/streak-engine'
import type { StreakState } from '@/features/habits/streak-engine'
import { taskDraftSchema, taskSchema } from '@/features/tasks/task-schema'
import type { Task, TaskDraft, TaskPatch } from '@/features/tasks/task-schema'
import { createId } from '@/shared/lib/id'
import { withWebOrigin } from '@/shared/lib/origin'
import { useToastStore } from '@/shared/store/use-toast-store'
import { profileSchema } from './profile-schema'
import type { Profile } from './profile-schema'
import { createStore } from './store'
import {
  normalizeTaskDueDate,
  normalizeTaskOrder,
  normalizeTaskOrigin,
  normalizeTaskPriority,
} from './task-parse'
import type {
  CheckInResult,
  DiscordSyncDoc,
  HabitLogRepository,
  HabitRepository,
  ProfilePatch,
  ProfileRepository,
  ReadableStore,
  RepositoryBundle,
  TaskRepository,
} from './types'

/**
 * Firestore implementation of the data layer. Mirrors the localStorage repository
 * exactly, so no hook or component changed when this replaced it.
 *
 * Invariants owned here:
 * - every write carries `origin: "web"` and a fresh `updatedAt` (`withWebOrigin`);
 * - habit logs use the deterministic `${habitId}_${dateKey}` document id;
 * - writes are optimistic, and roll back if Firestore rejects them;
 * - `meta/discordSync` is read-only and lives under the signed-in user.
 */

/** Only the four collections gate the skeleton; the Discord doc is a bonus read. */
const LISTENER_COUNT = 4

const discordSyncSchema = z.object({
  botOnline: z.boolean(),
  lastHeartbeat: z.string(),
  activeEmbedMessageId: z.string().nullable(),
  lastSyncedAt: z.string(),
})

export type FirestoreRepositoryBundle = RepositoryBundle & {
  mode: 'firestore'
  /** True once all four collection listeners have reported (data or error). */
  ready: ReadableStore<boolean>
  discordSync: ReadableStore<DiscordSyncDoc | null>
  /** Owner-only test notification; taskja-bot watches and acks the request. */
  sendOutboundPing: () => Promise<string>
  dispose: () => void
}

function toIso(value: unknown): string | null {
  if (typeof value === 'string') return value
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'object' && value !== null) {
    const candidate = value as { toDate?: () => Date }
    if (typeof candidate.toDate === 'function') return candidate.toDate().toISOString()
  }

  return null
}

/** Firestore rejects `undefined`; the UI uses it to mean "no value". */
function toDoc(value: Record<string, unknown>): DocumentData {
  return Object.fromEntries(Object.entries(value).filter(([, field]) => field !== undefined))
}

function toStreakState(habit: Habit): StreakState {
  return {
    currentStreak: habit.currentStreak,
    longestStreak: habit.longestStreak,
    lastCompletedDate: habit.lastCompletedDate,
    archived: habit.archived,
  }
}

const byTaskOrder = (left: Task, right: Task): number =>
  left.order - right.order || left.createdAt.localeCompare(right.createdAt)

const byHabitCreatedAt = (left: Habit, right: Habit): number =>
  left.createdAt.localeCompare(right.createdAt)

function parseTasks(snapshot: QuerySnapshot): Task[] {
  const rows: Task[] = []

  for (const entry of snapshot.docs) {
    const data = entry.data()
    const createdAt = toIso(data.createdAt)
    const updatedAt = toIso(data.updatedAt)
    if (createdAt === null || updatedAt === null) continue

    const parsed = taskSchema.safeParse({
      ...data,
      id: entry.id,
      notes: typeof data.notes === 'string' ? data.notes : undefined,
      category: typeof data.category === 'string' ? data.category : null,
      // taskja-bot writes uppercase priorities / dueTimestamp / no order;
      // normalize at this boundary so its docs are not silently dropped.
      priority: normalizeTaskPriority(data.priority),
      origin: normalizeTaskOrigin(data.origin),
      order: normalizeTaskOrder(data.order, createdAt),
      dueDate: normalizeTaskDueDate({
        dueDate: toIso(data.dueDate) ?? undefined,
        dueTimestamp: toIso(data.dueTimestamp),
      }),
      completedAt: toIso(data.completedAt),
      createdAt,
      updatedAt,
    })

    if (parsed.success) rows.push(parsed.data)
  }

  return rows.sort(byTaskOrder)
}

function parseHabits(snapshot: QuerySnapshot): Habit[] {
  const rows: Habit[] = []

  for (const entry of snapshot.docs) {
    const data = entry.data()
    const createdAt = toIso(data.createdAt)
    const updatedAt = toIso(data.updatedAt)
    if (createdAt === null || updatedAt === null) continue

    const parsed = habitSchema.safeParse({
      ...data,
      id: entry.id,
      lastCompletedDate: typeof data.lastCompletedDate === 'string' ? data.lastCompletedDate : null,
      createdAt,
      updatedAt,
    })

    if (parsed.success) rows.push(parsed.data)
  }

  return rows.sort(byHabitCreatedAt)
}

function parseHabitLogs(snapshot: QuerySnapshot): HabitLog[] {
  const rows: HabitLog[] = []

  for (const entry of snapshot.docs) {
    const checkedInAt = toIso(entry.data().checkedInAt)
    if (checkedInAt === null) continue

    const parsed = habitLogSchema.safeParse({
      ...entry.data(),
      id: entry.id,
      checkedInAt,
    })

    if (parsed.success) rows.push(parsed.data)
  }

  return rows.sort((left, right) => left.dateKey.localeCompare(right.dateKey))
}

function taskDoc(task: Task): DocumentData {
  return toDoc({
    id: task.id,
    title: task.title,
    notes: task.notes,
    priority: task.priority,
    dueDate: task.dueDate,
    category: task.category ?? null,
    order: task.order,
    completed: task.completed,
    completedAt: task.completedAt,
    origin: task.origin,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  })
}

function habitDoc(habit: Habit): DocumentData {
  return toDoc({
    id: habit.id,
    name: habit.name,
    icon: habit.icon,
    color: habit.color,
    archived: habit.archived,
    currentStreak: habit.currentStreak,
    longestStreak: habit.longestStreak,
    lastCompletedDate: habit.lastCompletedDate,
    origin: habit.origin,
    createdAt: habit.createdAt,
    updatedAt: habit.updatedAt,
  })
}

function habitLogDoc(log: HabitLog): DocumentData {
  return toDoc({
    id: log.id,
    habitId: log.habitId,
    dateKey: log.dateKey,
    completed: log.completed,
    origin: log.origin,
    checkedInAt: log.checkedInAt,
  })
}

function reportListenerError(label: string, error: unknown): void {
    // Suppress permission denied errors that happen during sign out race conditions
    if (error instanceof Error && error.message.includes('Missing or insufficient permissions')) {
      return
    }
    useToastStore.getState().notify({
      title: `Gagal memuat ${label}`,
      description: error instanceof Error ? error.message : 'Muat ulang halaman untuk mencoba lagi.',
      tone: 'danger',
    })
  }

export function createFirestoreRepositories(db: Firestore, uid: string): FirestoreRepositoryBundle {
  const tasksStore = createStore<Task[]>([])
  const habitsStore = createStore<Habit[]>([])
  const habitLogsStore = createStore<HabitLog[]>([])
  const profileStore = createStore<Profile | null>(null)
  const discordSyncStore = createStore<DiscordSyncDoc | null>(null)
  const readyStore = createStore(false)

  const userRef = doc(db, 'users', uid)
  const tasksRef = collection(db, 'users', uid, 'tasks')
  const habitsRef = collection(db, 'users', uid, 'habits')
  const habitLogsRef = collection(db, 'users', uid, 'habitLogs')

  const taskRef = (id: string) => doc(db, 'users', uid, 'tasks', id)
  const habitRef = (id: string) => doc(db, 'users', uid, 'habits', id)
  const habitLogRef = (id: string) => doc(db, 'users', uid, 'habitLogs', id)

  const timestamp = (): string => new Date().toISOString()

  let settled = 0

  function firstReport(): () => void {
    let pending = true
    return () => {
      if (!pending) return
      pending = false
      settled += 1
      if (settled === LISTENER_COUNT) readyStore.set(true)
    }
  }

  const tasksReported = firstReport()
  const habitsReported = firstReport()
  const habitLogsReported = firstReport()
  const profileReported = firstReport()

  const unsubscribeProfile = onSnapshot(
    userRef,
    (snapshot) => {
      const data = snapshot.data()
      const createdAt = data ? toIso(data.createdAt) : null
      const updatedAt = data ? toIso(data.updatedAt) : null

      const parsed =
        data && createdAt !== null && updatedAt !== null
          ? profileSchema.safeParse({ ...data, createdAt, updatedAt })
          : null

      profileStore.set(parsed?.success ? parsed.data : null)
      profileReported()
    },
    (error) => {
      if (!(error instanceof Error) || !error.message.includes('Missing or insufficient permissions')) {
        reportListenerError('profil', error)
      }
      profileReported()
    },
  )

  const unsubscribeTasks = onSnapshot(
    tasksRef,
    (snapshot) => {
      tasksStore.set(parseTasks(snapshot))
      tasksReported()
    },
    (error) => {
      if (!(error instanceof Error) || !error.message.includes('Missing or insufficient permissions')) {
        reportListenerError('task', error)
      }
      tasksReported()
    },
  )

  const unsubscribeHabits = onSnapshot(
    habitsRef,
    (snapshot) => {
      habitsStore.set(parseHabits(snapshot))
      habitsReported()
    },
    (error) => {
      if (!(error instanceof Error) || !error.message.includes('Missing or insufficient permissions')) {
        reportListenerError('kebiasaan', error)
      }
      habitsReported()
    },
  )

  const unsubscribeHabitLogs = onSnapshot(
    habitLogsRef,
    (snapshot) => {
      habitLogsStore.set(parseHabitLogs(snapshot))
      habitLogsReported()
    },
    (error) => {
      if (!(error instanceof Error) || !error.message.includes('Missing or insufficient permissions')) {
        reportListenerError('riwayat check-in', error)
      }
      habitLogsReported()
    },
  )

  const unsubscribeDiscordSync = onSnapshot(
    doc(db, 'users', uid, 'meta', 'discordSync'),
    (snapshot) => {
      const data = snapshot.data()
      if (!data) {
        discordSyncStore.set(null)
        return
      }

      const parsed = discordSyncSchema.safeParse({
        ...data,
        lastHeartbeat: toIso(data.lastHeartbeat),
        lastSyncedAt: toIso(data.lastSyncedAt),
      })

      discordSyncStore.set(parsed.success ? parsed.data : null)
    },
    () => {
      discordSyncStore.set(null)
    },
  )

  function findTask(id: string): Task {
    const task = tasksStore.getSnapshot().find((candidate) => candidate.id === id)
    if (!task) throw new Error(`Task dengan id "${id}" tidak ditemukan`)
    return task
  }

  function findHabit(id: string): Habit {
    const habit = habitsStore.getSnapshot().find((candidate) => candidate.id === id)
    if (!habit) throw new Error(`Kebiasaan dengan id "${id}" tidak ditemukan`)
    return habit
  }

  async function optimistic<T>(
    apply: () => T,
    rollback: () => void,
    write: () => Promise<void>,
  ): Promise<T> {
    const result = apply()
    try {
      await write()
      return result
    } catch (error) {
      rollback()
      throw error
    }
  }

  const tasks: TaskRepository = {
    getSnapshot: tasksStore.getSnapshot,
    subscribe: tasksStore.subscribe,

    async createTask(draft: TaskDraft) {
      const parsed = taskDraftSchema.parse(draft)
      const task = taskSchema.parse(
        withWebOrigin(
          {
            ...parsed,
            id: createId(),
            completed: false,
            completedAt: null,
            category: parsed.category ?? null,
            createdAt: timestamp(),
          },
          new Date(),
        ),
      )

      const previous = tasksStore.getSnapshot()

      return optimistic(
        () => {
          tasksStore.set([...previous, task].sort(byTaskOrder))
          return task
        },
        () => tasksStore.set(previous),
        () => setDoc(taskRef(task.id), taskDoc(task)),
      )
    },

    async updateTask(id: string, patch: TaskPatch) {
      const current = findTask(id)
      const completed = patch.completed ?? current.completed

      const next = taskSchema.parse(
        withWebOrigin(
          {
            title: patch.title ?? current.title,
            notes: patch.notes === undefined ? current.notes : patch.notes,
            priority: patch.priority ?? current.priority,
            dueDate: patch.dueDate === undefined ? current.dueDate : patch.dueDate,
            order: patch.order ?? current.order,
            category: patch.category === undefined ? (current.category ?? null) : patch.category,
            id: current.id,
            completed,
            completedAt: completed ? (current.completedAt ?? timestamp()) : null,
            createdAt: current.createdAt,
          },
          new Date(),
        ),
      )

      const previous = tasksStore.getSnapshot()

      return optimistic(
        () => {
          tasksStore.set(previous.map((task) => (task.id === id ? next : task)))
          return next
        },
        () => tasksStore.set(previous),
        () => setDoc(taskRef(id), taskDoc(next)),
      )
    },

    async deleteTask(id: string) {
      const task = findTask(id)
      const previous = tasksStore.getSnapshot()

      await optimistic(
        () => {
          tasksStore.set(previous.filter((candidate) => candidate.id !== task.id))
        },
        () => tasksStore.set(previous),
        () => deleteDoc(taskRef(task.id)),
      )
    },

    async restoreTask(task: Task) {
      const record = taskSchema.parse(task)
      const previous = tasksStore.getSnapshot()

      if (previous.some((candidate) => candidate.id === record.id)) return record

      return optimistic(
        () => {
          tasksStore.set([...previous, record].sort(byTaskOrder))
          return record
        },
        () => tasksStore.set(previous),
        () => setDoc(taskRef(record.id), taskDoc(record)),
      )
    },
  }

  const habits: HabitRepository = {
    getSnapshot: habitsStore.getSnapshot,
    subscribe: habitsStore.subscribe,

    async createHabit(draft: HabitDraft) {
      const parsed = habitDraftSchema.parse(draft)
      const habit = habitSchema.parse(
        withWebOrigin(
          {
            ...parsed,
            id: createId(),
            currentStreak: 0,
            longestStreak: 0,
            lastCompletedDate: null,
            createdAt: timestamp(),
          },
          new Date(),
        ),
      )

      const previous = habitsStore.getSnapshot()

      return optimistic(
        () => {
          habitsStore.set([...previous, habit])
          return habit
        },
        () => habitsStore.set(previous),
        () => setDoc(habitRef(habit.id), habitDoc(habit)),
      )
    },

    async updateHabit(id: string, patch: HabitPatch) {
      const current = findHabit(id)

      const next = habitSchema.parse(
        withWebOrigin(
          {
            id: current.id,
            name: patch.name ?? current.name,
            icon: patch.icon ?? current.icon,
            color: patch.color ?? current.color,
            archived: patch.archived ?? current.archived,
            currentStreak: current.currentStreak,
            longestStreak: current.longestStreak,
            lastCompletedDate: current.lastCompletedDate,
            createdAt: current.createdAt,
          },
          new Date(),
        ),
      )

      const previous = habitsStore.getSnapshot()

      return optimistic(
        () => {
          habitsStore.set(previous.map((habit) => (habit.id === id ? next : habit)))
          return next
        },
        () => habitsStore.set(previous),
        () => setDoc(habitRef(id), habitDoc(next)),
      )
    },
  }

  function buildHabitWithStreak(habit: Habit, state: StreakState): Habit {
    return habitSchema.parse(
      withWebOrigin(
        {
          id: habit.id,
          name: habit.name,
          icon: habit.icon,
          color: habit.color,
          archived: habit.archived,
          currentStreak: state.currentStreak,
          longestStreak: state.longestStreak,
          lastCompletedDate: state.lastCompletedDate,
          createdAt: habit.createdAt,
        },
        new Date(),
      ),
    )
  }

  const habitLogs: HabitLogRepository = {
    getSnapshot: habitLogsStore.getSnapshot,
    subscribe: habitLogsStore.subscribe,

    async checkIn(habitId: string, dateKey: string): Promise<CheckInResult> {
      const habit = findHabit(habitId)
      if (habit.archived) {
        throw new Error(`Kebiasaan "${habit.name}" sudah diarsip, jadi tidak bisa dicentang.`)
      }

      const id = habitLogId(habitId, dateKey)
      const existing = habitLogsStore.getSnapshot().find((log) => log.id === id)
      if (existing) return { habit, log: existing }

      const previousHabits = habitsStore.getSnapshot()
      const previousLogs = habitLogsStore.getSnapshot()

      const nextHabit = buildHabitWithStreak(habit, applyCheckIn(toStreakState(habit), dateKey))

      const log: HabitLog = habitLogSchema.parse({
        id,
        habitId,
        dateKey,
        completed: true,
        origin: 'web',
        checkedInAt: timestamp(),
      })

      return optimistic(
        () => {
          habitsStore.set(previousHabits.map((entry) => (entry.id === habitId ? nextHabit : entry)))
          habitLogsStore.set([...previousLogs, log].sort((left, right) => left.dateKey.localeCompare(right.dateKey)))
          return { habit: nextHabit, log }
        },
        () => {
          habitsStore.set(previousHabits)
          habitLogsStore.set(previousLogs)
        },
        async () => {
          const batch = writeBatch(db)
          batch.set(habitRef(habitId), habitDoc(nextHabit))
          batch.set(habitLogRef(id), habitLogDoc(log))
          await batch.commit()
        },
      )
    },

    async undoCheckIn(habitId: string, dateKey: string): Promise<Habit> {
      const habit = findHabit(habitId)
      const id = habitLogId(habitId, dateKey)

      const previousHabits = habitsStore.getSnapshot()
      const previousLogs = habitLogsStore.getSnapshot()
      const remaining = previousLogs.filter((log) => log.id !== id)

      const earlierKeys = remaining
        .filter((log) => log.habitId === habitId)
        .map((log) => log.dateKey)
        .sort()
      const previousCompletedDate =
        earlierKeys.length > 0 ? earlierKeys[earlierKeys.length - 1] : null

      const nextHabit = buildHabitWithStreak(
        habit,
        applyUndoCheckIn(toStreakState(habit), dateKey, previousCompletedDate),
      )

      return optimistic(
        () => {
          habitsStore.set(previousHabits.map((entry) => (entry.id === habitId ? nextHabit : entry)))
          habitLogsStore.set(remaining)
          return nextHabit
        },
        () => {
          habitsStore.set(previousHabits)
          habitLogsStore.set(previousLogs)
        },
        async () => {
          const batch = writeBatch(db)
          batch.delete(habitLogRef(id))
          batch.set(habitRef(habitId), habitDoc(nextHabit))
          await batch.commit()
        },
      )
    },
  }

  const profile: ProfileRepository = {
    getSnapshot: profileStore.getSnapshot,
    subscribe: profileStore.subscribe,

    async saveProfile(patch: ProfilePatch) {
      const current = profileStore.getSnapshot()
      if (current === null) throw new Error('Profil belum tersedia')

      const defined = Object.fromEntries(
        Object.entries(patch).filter(([, value]) => value !== undefined),
      )

      const next = profileSchema.parse({ ...current, ...defined, updatedAt: timestamp() })

      return optimistic(
        () => {
          profileStore.set(next)
          return next
        },
        () => profileStore.set(current),
        () => setDoc(userRef, toDoc(next)),
      )
    },
  }

  return {
    mode: 'firestore',
    tasks,
    habits,
    habitLogs,
    profile,
    ready: readyStore,
    discordSync: discordSyncStore,

    async sendOutboundPing() {
      const requestId = createId()
      await setDoc(doc(db, 'users', uid, 'meta', 'outboundPing'), {
        requestId,
        requestedAt: timestamp(),
        origin: 'web',
      })
      return requestId
    },

    dispose() {
      unsubscribeProfile()
      unsubscribeTasks()
      unsubscribeHabits()
      unsubscribeHabitLogs()
      unsubscribeDiscordSync()
    },
  }
}

/**
 * One live bundle per signed-in uid. React StrictMode mounts, unmounts and
 * re-mounts effects, so creation is cached: the second mount gets the same
 * listener set instead of leaking a duplicate.
 */
const bundles = new Map<string, FirestoreRepositoryBundle>()

export function getFirestoreBundle(db: Firestore, uid: string): FirestoreRepositoryBundle {
  const cached = bundles.get(uid)
  if (cached) return cached

  const bundle = createFirestoreRepositories(db, uid)
  bundles.set(uid, bundle)
  return bundle
}

export function releaseFirestoreBundle(uid: string): void {
  const bundle = bundles.get(uid)
  if (!bundle) return

  bundles.delete(uid)
  bundle.dispose()
}

/** Signing in as someone else must not keep the previous account's listeners alive. */
export function releaseOtherFirestoreBundles(keepUid: string): void {
  for (const uid of [...bundles.keys()]) {
    if (uid !== keepUid) releaseFirestoreBundle(uid)
  }
}