import { addDaysToKey } from '@/shared/lib/wita-date'
import type { HabitLog } from './habit-log-schema'
import type { Habit } from './habit-schema'

/**
 * Pure projections the Habits page renders from. Logs stay raw on the wire; the
 * page builds one index per snapshot instead of re-scanning the array per card.
 */

export type HabitDay = {
  dateKey: string
  done: boolean
}

export type HabitSummary = {
  active: number
  archived: number
  checkedToday: number
  bestStreak: number
}

/** `habitId → set of WITA date keys it was completed on`. */
export function buildHabitLogIndex(logs: readonly HabitLog[]): Map<string, Set<string>> {
  const index = new Map<string, Set<string>>()

  for (const log of logs) {
    const keys = index.get(log.habitId)
    if (keys) keys.add(log.dateKey)
    else index.set(log.habitId, new Set([log.dateKey]))
  }

  return index
}

export function isHabitCheckedOn(
  habitId: string,
  dateKey: string,
  index: ReadonlyMap<string, Set<string>>,
): boolean {
  return index.get(habitId)?.has(dateKey) ?? false
}

/** Oldest first, ending today — the order the seven-day rail reads left to right. */
export function selectRecentDateKeys(todayKey: string, length = 7): string[] {
  const keys: string[] = []
  for (let offset = length - 1; offset >= 0; offset -= 1) keys.push(addDaysToKey(todayKey, -offset))
  return keys
}

export function selectHabitWeek(
  habitId: string,
  index: ReadonlyMap<string, Set<string>>,
  todayKey: string,
  length = 7,
): HabitDay[] {
  return selectRecentDateKeys(todayKey, length).map((dateKey) => ({
    dateKey,
    done: isHabitCheckedOn(habitId, dateKey, index),
  }))
}

/** Active habits keep repository order; archived ones drop to their own section. */
export function partitionHabits(habits: readonly Habit[]): { active: Habit[]; archived: Habit[] } {
  const active: Habit[] = []
  const archived: Habit[] = []

  for (const habit of habits) {
    if (habit.archived) archived.push(habit)
    else active.push(habit)
  }

  return { active, archived }
}

/** Archived habits are excluded: an archived card is not meant to be checked in. */
export function countCheckedToday(
  habits: readonly Habit[],
  index: ReadonlyMap<string, Set<string>>,
  todayKey: string,
): number {
  return habits.filter(
    (habit) => !habit.archived && isHabitCheckedOn(habit.id, todayKey, index),
  ).length
}

export function selectHabitSummary(
  habits: readonly Habit[],
  index: ReadonlyMap<string, Set<string>>,
  todayKey: string,
): HabitSummary {
  let active = 0
  let archived = 0
  let bestStreak = 0

  for (const habit of habits) {
    if (habit.archived) {
      archived += 1
      continue
    }

    active += 1
    bestStreak = Math.max(bestStreak, habit.currentStreak)
  }

  return {
    active,
    archived,
    checkedToday: countCheckedToday(habits, index, todayKey),
    bestStreak,
  }
}

/** Streak lengths worth celebrating; short on purpose — a burst every day means nothing. */
export const MILESTONE_STREAKS = [3, 7, 14, 30, 100] as const

export function isMilestoneStreak(streak: number): boolean {
  return (MILESTONE_STREAKS as readonly number[]).includes(streak)
}
