import type { Habit, HabitDraft, HabitPatch } from '@/features/habits/habit-schema'
import type { HabitLog } from '@/features/habits/habit-log-schema'
import type { Task, TaskDraft, TaskPatch } from '@/features/tasks/task-schema'
import type { Profile } from './profile-schema'

/**
 * The data-layer contract every UI hook talks to.
 *
 * Phase 4 swaps the implementation behind this interface (localStorage → Firestore)
 * without touching a single component: nothing outside `shared/repositories`
 * imports `firebase/*` or `window.localStorage`.
 */

export type Unsubscribe = () => void

/** Minimal read side of a collection: what `useSyncExternalStore` needs. */
export type ReadableStore<T> = {
  /** Must return the same reference until the collection actually changes. */
  getSnapshot: () => T
  /** Replays the current snapshot to the listener, then every change. */
  subscribe: (listener: (state: T) => void) => Unsubscribe
}

export type TaskRepository = ReadableStore<Task[]> & {
  createTask: (draft: TaskDraft) => Promise<Task>
  updateTask: (id: string, patch: TaskPatch) => Promise<Task>
  deleteTask: (id: string) => Promise<void>
  /** Re-insert an exact prior record — the target of the 5-second Undo toast. */
  restoreTask: (task: Task) => Promise<Task>
}

export type HabitRepository = ReadableStore<Habit[]> & {
  createHabit: (draft: HabitDraft) => Promise<Habit>
  updateHabit: (id: string, patch: HabitPatch) => Promise<Habit>
}

export type CheckInResult = {
  habit: Habit
  log: HabitLog
}

/**
 * Logs own check-in/undo because one tap must update the habit streak and the
 * log row as a single unit — splitting them would allow drift.
 */
export type HabitLogRepository = ReadableStore<HabitLog[]> & {
  checkIn: (habitId: string, dateKey: string) => Promise<CheckInResult>
  /** Returns the habit after its streak has been rewound. */
  undoCheckIn: (habitId: string, dateKey: string) => Promise<Habit>
}

export type ProfilePatch = Partial<Pick<Profile, 'displayName' | 'photoURL' | 'theme'>>

export type ProfileRepository = ReadableStore<Profile | null> & {
  saveProfile: (patch: ProfilePatch) => Promise<Profile>
}

export type RepositoryBundle = {
  mode: 'local' | 'firestore'
  tasks: TaskRepository
  habits: HabitRepository
  habitLogs: HabitLogRepository
  profile: ProfileRepository
}

/** `users/{ownerUid}/meta/discordSync` — written by the Admin SDK only. */
export type DiscordSyncDoc = {
  botOnline: boolean
  lastHeartbeat: string
  activeEmbedMessageId: string | null
  lastSyncedAt: string
}
