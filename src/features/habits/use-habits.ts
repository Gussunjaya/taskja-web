import { useMemo, useSyncExternalStore } from 'react'
import { getRepositories } from '@/shared/repositories'
import type { HabitLogRepository, HabitRepository, RepositoryBundle } from '@/shared/repositories/types'
import type { Habit } from './habit-schema'
import type { HabitLog } from './habit-log-schema'

/** Habits and their logs must move together, so both repositories travel as one unit. */
export type HabitRepositories = Pick<RepositoryBundle, 'habits' | 'habitLogs'>

export type HabitsController = {
  habits: Habit[]
  createHabit: HabitRepository['createHabit']
  updateHabit: HabitRepository['updateHabit']
  checkIn: HabitLogRepository['checkIn']
  undoCheckIn: HabitLogRepository['undoCheckIn']
}

/**
 * Habit read + write surface. The check-in actions live on the log repository
 * because one tap has to update the habit streak and its deterministic log row
 * as a single atomic write.
 */
export function useHabits(bundle: HabitRepositories = getRepositories()): HabitsController {
  const { habits, habitLogs } = bundle
  const list = useSyncExternalStore(habits.subscribe, habits.getSnapshot, habits.getSnapshot)

  return useMemo(
    () => ({
      habits: list,
      createHabit: habits.createHabit,
      updateHabit: habits.updateHabit,
      checkIn: habitLogs.checkIn,
      undoCheckIn: habitLogs.undoCheckIn,
    }),
    [list, habits, habitLogs],
  )
}

/** Raw log rows — used by the streak grid and by future analytics. */
export function useHabitLogs(bundle: HabitRepositories = getRepositories()): HabitLog[] {
  return useSyncExternalStore(
    bundle.habitLogs.subscribe,
    bundle.habitLogs.getSnapshot,
    bundle.habitLogs.getSnapshot,
  )
}
