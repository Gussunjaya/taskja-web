import { diffInDaysKeys, getWitaDateKey, isWitaDateKey } from '@/shared/lib/wita-date'

/**
 * The streak fields a habit owns. Kept structural (no Firestore types) so the
 * engine is pure and testable, and so the repository can hand it either a full
 * Habit or a subset.
 */
export type StreakState = {
  currentStreak: number
  longestStreak: number
  lastCompletedDate: string | null
  archived?: boolean
}

const EMPTY: StreakState = { currentStreak: 0, longestStreak: 0, lastCompletedDate: null }

/**
 * Pure streak arithmetic for a check-in on `dateKey`.
 *
 * - no history → 1
 * - yesterday → +1
 * - today or earlier → unchanged (a check-in can never lower the streak)
 * - a gap of two or more days → restarts at 1
 */
export function computeNextStreak(
  currentStreak: number,
  lastCompletedDate: string | null,
  dateKey: string,
): number {
  if (lastCompletedDate === null) return 1

  const gap = diffInDaysKeys(lastCompletedDate, dateKey)
  if (gap <= 0) return currentStreak
  if (gap === 1) return currentStreak + 1
  return 1
}

/** Apply a check-in to the full habit state, keeping the longest run intact. */
export function applyCheckIn(state: StreakState, dateKey: string): StreakState {
  if (state.archived) return state
  if (state.lastCompletedDate === dateKey) return state

  // A backdated check-in must not move `lastCompletedDate` backwards.
  if (state.lastCompletedDate !== null && diffInDaysKeys(state.lastCompletedDate, dateKey) < 0) {
    return state
  }

  const currentStreak = computeNextStreak(state.currentStreak, state.lastCompletedDate, dateKey)

  return {
    ...state,
    currentStreak,
    longestStreak: Math.max(state.longestStreak, currentStreak),
    lastCompletedDate: dateKey,
  }
}

/**
 * Undo a check-in. `previousCompletedDate` is the latest remaining log before
 * the undone day, or `null` when that was the only one.
 *
 * Undoing today after a run that ended yesterday restores the pre-today value;
 * undoing today when the previous log is older means the run had already broken,
 * so the streak becomes 0. `longestStreak` is never lowered.
 */
export function applyUndoCheckIn(
  state: StreakState,
  undoneDateKey: string,
  previousCompletedDate: string | null,
): StreakState {
  if (state.archived) return state
  if (state.lastCompletedDate !== undoneDateKey) return state

  if (previousCompletedDate === null) {
    return { ...state, currentStreak: 0, lastCompletedDate: null }
  }

  const gap = diffInDaysKeys(previousCompletedDate, undoneDateKey)
  const currentStreak = gap === 1 ? Math.max(state.currentStreak - 1, 0) : 0

  return {
    ...state,
    currentStreak,
    longestStreak: Math.max(state.longestStreak, currentStreak),
    lastCompletedDate: previousCompletedDate,
  }
}

const ascending = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)

/**
 * Rebuild streak state from the log keys alone. Used to repair drift and to
 * verify the incremental path; never called from a render path that writes.
 *
 * A run that ended yesterday is still alive (the day is not over yet); a run
 * that ended earlier than yesterday is displayed as 0. Future keys are ignored.
 */
export function recomputeFromLogs(
  dateKeys: readonly string[],
  todayKey: string = getWitaDateKey(),
): StreakState {
  const unique = [...new Set(dateKeys.filter(isWitaDateKey))]
    .filter((key) => diffInDaysKeys(key, todayKey) >= 0)
    .sort(ascending)

  if (unique.length === 0) return { ...EMPTY }

  let longestStreak = 1
  let run = 1
  for (let index = 1; index < unique.length; index += 1) {
    if (diffInDaysKeys(unique[index - 1], unique[index]) === 1) {
      run += 1
    } else {
      run = 1
    }
    longestStreak = Math.max(longestStreak, run)
  }

  const lastCompletedDate = unique[unique.length - 1]
  const daysSinceLast = diffInDaysKeys(lastCompletedDate, todayKey)

  let currentStreak = 0
  if (daysSinceLast <= 1) {
    currentStreak = 1
    for (let index = unique.length - 1; index > 0; index -= 1) {
      if (diffInDaysKeys(unique[index - 1], unique[index]) !== 1) break
      currentStreak += 1
    }
  }

  return { currentStreak, longestStreak, lastCompletedDate }
}

/**
 * True when the habit is checked in through yesterday but not today — the only
 * state where the streak can still break. Archived and already-broken habits
 * are never "at risk".
 */
export function isStreakAtRisk(state: StreakState, todayKey: string = getWitaDateKey()): boolean {
  if (state.archived) return false
  if (state.currentStreak <= 0 || state.lastCompletedDate === null) return false

  return diffInDaysKeys(state.lastCompletedDate, todayKey) === 1
}
