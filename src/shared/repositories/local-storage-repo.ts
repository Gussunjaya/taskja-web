import { habitLogId, habitLogSchema } from '@/features/habits/habit-log-schema'
import type { HabitLog } from '@/features/habits/habit-log-schema'
import { habitDraftSchema, habitSchema } from '@/features/habits/habit-schema'
import type { Habit, HabitDraft, HabitPatch } from '@/features/habits/habit-schema'
import { applyCheckIn, applyUndoCheckIn } from '@/features/habits/streak-engine'
import type { StreakState } from '@/features/habits/streak-engine'
import { taskDraftSchema, taskSchema } from '@/features/tasks/task-schema'
import type { Task, TaskDraft, TaskPatch } from '@/features/tasks/task-schema'
import { withWebOrigin } from '@/shared/lib/origin'
import { getWitaDateKey } from '@/shared/lib/wita-date'
import { createBlankProfile, createMockProfile, createMockSeed } from './mock-seed'
import { profileSchema } from './profile-schema'
import type { Profile } from './profile-schema'
import type {
  CheckInResult,
  HabitLogRepository,
  HabitRepository,
  ProfilePatch,
  ProfileRepository,
  ReadableStore,
  RepositoryBundle,
  TaskRepository,
} from './types'

/**
 * The Phase 2-3 data layer: a versioned localStorage document behind the same
 * interface Firestore will implement in Phase 4.
 *
 * Two behaviours exist only to make the UI honest before a backend exists:
 * - a short simulated latency, so optimistic states are actually visible;
 * - `failWrites`, so rollback is testable instead of theoretical.
 */

export const TASKJA_STORAGE_KEY = 'taskja-data-v1'

const STORAGE_VERSION = 1

export type WriteOperation =
  | 'task.create'
  | 'task.update'
  | 'task.delete'
  | 'task.restore'
  | 'habit.create'
  | 'habit.update'
  | 'habit.checkIn'
  | 'habit.undoCheckIn'
  | 'profile.save'

export type LocalStorageRepositoryOptions = {
  /** Simulated round-trip in ms. 0 keeps tests fast; the app uses 120-250. */
  latencyMs?: number
  /** Seed the first-run dataset. Tests turn this off for an empty workspace. */
  seed?: boolean
  now?: () => Date
  /** Injected failure switch; returns true to make the next write fail. */
  failWrites?: (operation: WriteOperation) => boolean
}

type PersistedPayload = {
  version: number
  tasks: Task[]
  habits: Habit[]
  habitLogs: HabitLog[]
  profile: Profile | null
}

type InternalStore<T> = ReadableStore<T> & { set: (next: T) => void }

function createStore<T>(initial: T): InternalStore<T> {
  let value = initial
  const listeners = new Set<(state: T) => void>()

  return {
    getSnapshot: () => value,
    subscribe(listener) {
      listeners.add(listener)
      // Replay immediately: a hook that mounts mid-flight still gets a snapshot.
      listener(value)
      return () => {
        listeners.delete(listener)
      }
    },
    set(next) {
      if (Object.is(next, value)) return
      value = next
      for (const listener of listeners) listener(value)
    },
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** One bad row reseeds rather than letting a half-valid document into the app. */
function readPersistedPayload(): PersistedPayload | null {
  try {
    const raw = window.localStorage.getItem(TASKJA_STORAGE_KEY)
    if (raw === null) return null

    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== STORAGE_VERSION) return null

    const tasks = taskSchema.array().safeParse(parsed.tasks)
    const habits = habitSchema.array().safeParse(parsed.habits)
    const habitLogs = habitLogSchema.array().safeParse(parsed.habitLogs)
    const profile = profileSchema.nullable().safeParse(parsed.profile)

    if (!tasks.success || !habits.success || !habitLogs.success || !profile.success) return null

    return {
      version: STORAGE_VERSION,
      tasks: tasks.data,
      habits: habits.data,
      habitLogs: habitLogs.data,
      profile: profile.data,
    }
  } catch {
    return null
  }
}

function createInitialPayload(seed: boolean, now: Date): PersistedPayload {
  if (!seed) {
    return {
      version: STORAGE_VERSION,
      tasks: [],
      habits: [],
      habitLogs: [],
      profile: createBlankProfile(now),
    }
  }

  const todayKey = getWitaDateKey(now)
  const { tasks, habits, habitLogs } = createMockSeed(todayKey)

  return {
    version: STORAGE_VERSION,
    tasks,
    habits,
    habitLogs,
    profile: createMockProfile(todayKey),
  }
}

function createId(): string {
  const source = globalThis.crypto
  if (typeof source?.randomUUID === 'function') return source.randomUUID()

  const bytes = new Uint8Array(16)
  source.getRandomValues(bytes)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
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

export function createLocalStorageRepositories(
  options: LocalStorageRepositoryOptions = {},
): RepositoryBundle {
  const { latencyMs = 180, seed = true, now = () => new Date(), failWrites = () => false } = options

  const stored = readPersistedPayload()
  const initial = stored ?? createInitialPayload(seed, now())

  const tasksStore = createStore<Task[]>(initial.tasks)
  const habitsStore = createStore<Habit[]>(initial.habits)
  const habitLogsStore = createStore<HabitLog[]>(initial.habitLogs)
  const profileStore = createStore<Profile | null>(initial.profile)

  function persist(): void {
    try {
      window.localStorage.setItem(
        TASKJA_STORAGE_KEY,
        JSON.stringify({
          version: STORAGE_VERSION,
          tasks: tasksStore.getSnapshot(),
          habits: habitsStore.getSnapshot(),
          habitLogs: habitLogsStore.getSnapshot(),
          profile: profileStore.getSnapshot(),
        } satisfies PersistedPayload),
      )
    } catch {
      // A blocked or full storage must not break a usable in-memory session.
    }
  }

  if (stored === null) persist()

  const delay = (): Promise<void> =>
    latencyMs <= 0
      ? Promise.resolve()
      : new Promise((resolve) => {
          setTimeout(resolve, latencyMs)
        })

  /**
   * Apply the change, let the UI see it, then either confirm or roll back.
   * `apply` runs synchronously so the optimistic snapshot exists before the
   * promise is awaited — that is what makes the interaction feel instant.
   */
  async function optimistic<T>(
    operation: WriteOperation,
    apply: () => T,
    rollback: () => void,
  ): Promise<T> {
    const result = apply()
    await delay()

    if (failWrites(operation)) {
      rollback()
      persist()
      throw new Error(`Gagal menyimpan perubahan (${operation}). Coba lagi.`)
    }

    persist()
    return result
  }

  const timestamp = (): string => now().toISOString()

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

  function createTaskRecord(draft: TaskDraft): Task {
    const parsed = taskDraftSchema.parse(draft)
    const stamp = timestamp()

    return taskSchema.parse(
      withWebOrigin(
        {
          ...parsed,
          id: createId(),
          completed: false,
          completedAt: null,
          category: parsed.category ?? null,
          createdAt: stamp,
        },
        now(),
      ),
    )
  }

  const tasks: TaskRepository = {
    getSnapshot: tasksStore.getSnapshot,
    subscribe: tasksStore.subscribe,

    async createTask(draft) {
      const task = createTaskRecord(draft)
      const previous = tasksStore.getSnapshot()

      return optimistic(
        'task.create',
        () => {
          tasksStore.set([...previous, task].sort(byTaskOrder))
          return task
        },
        () => tasksStore.set(previous),
      )
    },

    async updateTask(id, patch: TaskPatch) {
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
          now(),
        ),
      )

      const previous = tasksStore.getSnapshot()

      return optimistic(
        'task.update',
        () => {
          tasksStore.set(previous.map((task) => (task.id === id ? next : task)))
          return next
        },
        () => tasksStore.set(previous),
      )
    },

    async deleteTask(id) {
      const task = findTask(id)
      const previous = tasksStore.getSnapshot()

      await optimistic(
        'task.delete',
        () => {
          tasksStore.set(previous.filter((candidate) => candidate.id !== task.id))
        },
        () => tasksStore.set(previous),
      )
    },

    async restoreTask(task) {
      // Undo puts the exact prior record back: no re-stamping, or the toast
      // would silently alter the task it claims to restore.
      const record = taskSchema.parse(task)
      const previous = tasksStore.getSnapshot()

      if (previous.some((candidate) => candidate.id === record.id)) return record

      return optimistic(
        'task.restore',
        () => {
          tasksStore.set([...previous, record].sort(byTaskOrder))
          return record
        },
        () => tasksStore.set(previous),
      )
    },
  }

  function createHabitRecord(draft: HabitDraft): Habit {
    const parsed = habitDraftSchema.parse(draft)

    return habitSchema.parse(
      withWebOrigin(
        {
          ...parsed,
          id: createId(),
          currentStreak: 0,
          longestStreak: 0,
          lastCompletedDate: null,
          createdAt: timestamp(),
        },
        now(),
      ),
    )
  }

  const habits: HabitRepository = {
    getSnapshot: habitsStore.getSnapshot,
    subscribe: habitsStore.subscribe,

    async createHabit(draft) {
      const habit = createHabitRecord(draft)
      const previous = habitsStore.getSnapshot()

      return optimistic(
        'habit.create',
        () => {
          habitsStore.set([...previous, habit])
          return habit
        },
        () => habitsStore.set(previous),
      )
    },

    async updateHabit(id, patch: HabitPatch) {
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
          now(),
        ),
      )

      const previous = habitsStore.getSnapshot()

      return optimistic(
        'habit.update',
        () => {
          habitsStore.set(previous.map((habit) => (habit.id === id ? next : habit)))
          return next
        },
        () => habitsStore.set(previous),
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
        now(),
      ),
    )
  }

  const habitLogs: HabitLogRepository = {
    getSnapshot: habitLogsStore.getSnapshot,
    subscribe: habitLogsStore.subscribe,

    async checkIn(habitId, dateKey): Promise<CheckInResult> {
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

      const log: HabitLog = {
        id,
        habitId,
        dateKey,
        completed: true,
        origin: 'web',
        checkedInAt: timestamp(),
      }

      return optimistic(
        'habit.checkIn',
        () => {
          habitsStore.set(previousHabits.map((entry) => (entry.id === habitId ? nextHabit : entry)))
          habitLogsStore.set([...previousLogs, habitLogSchema.parse(log)])
          return { habit: nextHabit, log }
        },
        () => {
          habitsStore.set(previousHabits)
          habitLogsStore.set(previousLogs)
        },
      )
    },

    async undoCheckIn(habitId, dateKey) {
      const habit = findHabit(habitId)
      const id = habitLogId(habitId, dateKey)

      const previousHabits = habitsStore.getSnapshot()
      const previousLogs = habitLogsStore.getSnapshot()
      const remaining = previousLogs.filter((log) => log.id !== id)

      const earlierKeys = remaining
        .filter((log) => log.habitId === habitId)
        .map((log) => log.dateKey)
        .sort()
      const previousCompletedDate = earlierKeys.length > 0 ? earlierKeys[earlierKeys.length - 1] : null

      const nextHabit = buildHabitWithStreak(
        habit,
        applyUndoCheckIn(toStreakState(habit), dateKey, previousCompletedDate),
      )

      return optimistic(
        'habit.undoCheckIn',
        () => {
          habitsStore.set(previousHabits.map((entry) => (entry.id === habitId ? nextHabit : entry)))
          habitLogsStore.set(remaining)
          return nextHabit
        },
        () => {
          habitsStore.set(previousHabits)
          habitLogsStore.set(previousLogs)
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
        'profile.save',
        () => {
          profileStore.set(next)
          return next
        },
        () => profileStore.set(current),
      )
    },
  }

  return { mode: 'local', tasks, habits, habitLogs, profile }
}
