import { describe, expect, it } from 'vitest'
import {
  applyCheckIn,
  applyUndoCheckIn,
  computeNextStreak,
  isStreakAtRisk,
  recomputeFromLogs,
} from './streak-engine'
import type { StreakState } from './streak-engine'

const fresh: StreakState = { currentStreak: 0, longestStreak: 0, lastCompletedDate: null }

function state(partial: Partial<StreakState>): StreakState {
  return { ...fresh, ...partial }
}

describe('computeNextStreak', () => {
  it('starts at 1 when the habit has no history', () => {
    expect(computeNextStreak(0, null, '2026-12-04')).toBe(1)
  })

  it('adds one day when the last check-in was yesterday', () => {
    expect(computeNextStreak(7, '2026-12-03', '2026-12-04')).toBe(8)
  })

  it('is a no-op when the last check-in is today', () => {
    expect(computeNextStreak(7, '2026-12-04', '2026-12-04')).toBe(7)
  })

  it('never increments for a date older than the last check-in', () => {
    expect(computeNextStreak(7, '2026-12-04', '2026-12-02')).toBe(7)
  })

  it('restarts at 1 after a two-day gap', () => {
    expect(computeNextStreak(9, '2026-12-02', '2026-12-04')).toBe(1)
  })

  it('restarts at 1 after a gap that crosses the year boundary', () => {
    expect(computeNextStreak(4, '2026-12-30', '2027-01-02')).toBe(1)
  })

  it('adds one day across the year boundary', () => {
    expect(computeNextStreak(4, '2026-12-31', '2027-01-01')).toBe(5)
  })
})

describe('applyCheckIn', () => {
  it('creates the first streak and records the day', () => {
    expect(applyCheckIn(fresh, '2026-12-04')).toEqual({
      currentStreak: 1,
      longestStreak: 1,
      lastCompletedDate: '2026-12-04',
    })
  })

  it('extends a run that ended yesterday', () => {
    expect(
      applyCheckIn(state({ currentStreak: 3, longestStreak: 5, lastCompletedDate: '2026-12-03' }), '2026-12-04'),
    ).toEqual({ currentStreak: 4, longestStreak: 5, lastCompletedDate: '2026-12-04' })
  })

  it('does not double-count a same-day check-in', () => {
    const today = state({ currentStreak: 4, longestStreak: 4, lastCompletedDate: '2026-12-04' })
    expect(applyCheckIn(today, '2026-12-04')).toEqual(today)
  })

  it('raises longestStreak when the live run passes it', () => {
    expect(
      applyCheckIn(state({ currentStreak: 5, longestStreak: 5, lastCompletedDate: '2026-12-03' }), '2026-12-04'),
    ).toEqual({ currentStreak: 6, longestStreak: 6, lastCompletedDate: '2026-12-04' })
  })

  it('keeps the old longestStreak when a run resets', () => {
    expect(
      applyCheckIn(state({ currentStreak: 2, longestStreak: 11, lastCompletedDate: '2026-11-30' }), '2026-12-04'),
    ).toEqual({ currentStreak: 1, longestStreak: 11, lastCompletedDate: '2026-12-04' })
  })

  it('ignores archived habits entirely', () => {
    const archived = state({ currentStreak: 3, longestStreak: 3, lastCompletedDate: '2026-12-03', archived: true })
    expect(applyCheckIn(archived, '2026-12-04')).toEqual(archived)
  })
})

describe('applyUndoCheckIn', () => {
  const today = state({ currentStreak: 6, longestStreak: 9, lastCompletedDate: '2026-12-04' })

  it('restores the prior streak when the previous log was yesterday', () => {
    expect(applyUndoCheckIn(today, '2026-12-04', '2026-12-03')).toEqual({
      currentStreak: 5,
      longestStreak: 9,
      lastCompletedDate: '2026-12-03',
    })
  })

  it('drops the streak to zero when the previous log is older than yesterday', () => {
    expect(applyUndoCheckIn(today, '2026-12-04', '2026-11-28')).toEqual({
      currentStreak: 0,
      longestStreak: 9,
      lastCompletedDate: '2026-11-28',
    })
  })

  it('clears the history when no earlier log exists', () => {
    expect(applyUndoCheckIn(today, '2026-12-04', null)).toEqual({
      currentStreak: 0,
      longestStreak: 9,
      lastCompletedDate: null,
    })
  })

  it('never lowers longestStreak', () => {
    const shortRun = state({ currentStreak: 1, longestStreak: 1, lastCompletedDate: '2026-12-04' })
    expect(applyUndoCheckIn(shortRun, '2026-12-04', null).longestStreak).toBe(1)
  })

  it('ignores an undo for a day that is not the last check-in', () => {
    expect(applyUndoCheckIn(today, '2026-12-02', '2026-12-01')).toEqual(today)
  })

  it('ignores archived habits', () => {
    const archived = { ...today, archived: true }
    expect(applyUndoCheckIn(archived, '2026-12-04', '2026-12-03')).toEqual(archived)
  })
})

describe('recomputeFromLogs', () => {
  it('returns an empty state for no logs', () => {
    expect(recomputeFromLogs([], '2026-12-04')).toEqual(fresh)
  })

  it('counts a consecutive run ending today', () => {
    const logs = ['2026-12-02', '2026-12-03', '2026-12-04']
    expect(recomputeFromLogs(logs, '2026-12-04')).toEqual({
      currentStreak: 3,
      longestStreak: 3,
      lastCompletedDate: '2026-12-04',
    })
  })

  it('keeps a run ending yesterday alive', () => {
    expect(recomputeFromLogs(['2026-12-01', '2026-12-02', '2026-12-03'], '2026-12-04')).toEqual({
      currentStreak: 3,
      longestStreak: 3,
      lastCompletedDate: '2026-12-03',
    })
  })

  it('zeroes the current streak when the last log is older than yesterday', () => {
    expect(recomputeFromLogs(['2026-11-29', '2026-11-30'], '2026-12-04')).toEqual({
      currentStreak: 0,
      longestStreak: 2,
      lastCompletedDate: '2026-11-30',
    })
  })

  it('keeps the longest run from history when a later run is shorter', () => {
    const logs = [
      '2026-11-20',
      '2026-11-21',
      '2026-11-22',
      '2026-11-23',
      '2026-12-03',
      '2026-12-04',
    ]
    expect(recomputeFromLogs(logs, '2026-12-04')).toEqual({
      currentStreak: 2,
      longestStreak: 4,
      lastCompletedDate: '2026-12-04',
    })
  })

  it('deduplicates repeated keys instead of inflating the run', () => {
    const logs = ['2026-12-04', '2026-12-04', '2026-12-03', '2026-12-03']
    expect(recomputeFromLogs(logs, '2026-12-04').currentStreak).toBe(2)
  })

  it('ignores future keys so a clock skew cannot fake a streak', () => {
    expect(recomputeFromLogs(['2026-12-04', '2026-12-05'], '2026-12-04')).toEqual({
      currentStreak: 1,
      longestStreak: 1,
      lastCompletedDate: '2026-12-04',
    })
  })

  it('drops malformed keys instead of throwing', () => {
    expect(recomputeFromLogs(['2026-12-04', 'nope', '2026-02-30'], '2026-12-04').currentStreak).toBe(1)
  })

  it('matches the incremental engine over a mixed history', () => {
    const history = [
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
    ]
    const incremental = history.reduce<StreakState>((acc, key) => applyCheckIn(acc, key), fresh)
    expect(recomputeFromLogs(history, '2026-12-04')).toEqual(incremental)
  })
})

describe('isStreakAtRisk', () => {
  it('is at risk when the last check-in was yesterday', () => {
    expect(isStreakAtRisk(state({ currentStreak: 4, lastCompletedDate: '2026-12-03' }), '2026-12-04')).toBe(true)
  })

  it('is safe once today is checked in', () => {
    expect(isStreakAtRisk(state({ currentStreak: 5, lastCompletedDate: '2026-12-04' }), '2026-12-04')).toBe(false)
  })

  it('is not at risk when the streak is already broken', () => {
    expect(isStreakAtRisk(state({ currentStreak: 0, lastCompletedDate: '2026-12-01' }), '2026-12-04')).toBe(false)
  })

  it('is not at risk without a streak', () => {
    expect(isStreakAtRisk(fresh, '2026-12-04')).toBe(false)
  })

  it('is not at risk for archived habits', () => {
    const archived = state({ currentStreak: 4, lastCompletedDate: '2026-12-03', archived: true })
    expect(isStreakAtRisk(archived, '2026-12-04')).toBe(false)
  })
})
