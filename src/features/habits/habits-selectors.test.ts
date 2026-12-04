import { describe, expect, it } from 'vitest'
import type { HabitLog } from './habit-log-schema'
import type { Habit } from './habit-schema'
import {
  buildHabitLogIndex,
  countCheckedToday,
  isHabitCheckedOn,
  isMilestoneStreak,
  MILESTONE_STREAKS,
  partitionHabits,
  selectHabitSummary,
  selectHabitWeek,
  selectRecentDateKeys,
} from './habits-selectors'

const TODAY = '2026-12-04'

function habit(partial: Partial<Habit> & Pick<Habit, 'id' | 'name'>): Habit {
  return {
    icon: 'droplet',
    color: 'indigo',
    archived: false,
    currentStreak: 0,
    longestStreak: 0,
    lastCompletedDate: null,
    origin: 'web',
    createdAt: '2026-11-01T06:00:00.000Z',
    updatedAt: '2026-11-01T06:00:00.000Z',
    ...partial,
  }
}

function log(habitId: string, dateKey: string): HabitLog {
  return {
    id: `${habitId}_${dateKey}`,
    habitId,
    dateKey,
    completed: true,
    origin: 'web',
    checkedInAt: `${dateKey}T01:30:00.000Z`,
  }
}

describe('buildHabitLogIndex', () => {
  it('groups date keys by habit id', () => {
    const index = buildHabitLogIndex([log('a', '2026-12-03'), log('a', '2026-12-04'), log('b', '2026-12-04')])

    expect(index.get('a')).toEqual(new Set(['2026-12-03', '2026-12-04']))
    expect(index.get('b')).toEqual(new Set(['2026-12-04']))
  })

  it('returns an empty map for no logs', () => {
    expect(buildHabitLogIndex([]).size).toBe(0)
  })
})

describe('isHabitCheckedOn', () => {
  const index = buildHabitLogIndex([log('a', '2026-12-04')])

  it('is true for a logged day', () => {
    expect(isHabitCheckedOn('a', '2026-12-04', index)).toBe(true)
  })

  it('is false for a missing day or unknown habit', () => {
    expect(isHabitCheckedOn('a', '2026-12-03', index)).toBe(false)
    expect(isHabitCheckedOn('zzz', '2026-12-04', index)).toBe(false)
  })
})

describe('selectRecentDateKeys', () => {
  it('returns an ascending week ending today by default', () => {
    expect(selectRecentDateKeys(TODAY)).toEqual([
      '2026-11-28',
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
    ])
  })

  it('honours a custom length', () => {
    expect(selectRecentDateKeys(TODAY, 3)).toEqual(['2026-12-02', '2026-12-03', '2026-12-04'])
  })
})

describe('selectHabitWeek', () => {
  it('marks the days that have a log', () => {
    const index = buildHabitLogIndex([log('a', '2026-12-02'), log('a', '2026-12-04')])
    const week = selectHabitWeek('a', index, TODAY)

    expect(week.map((day) => day.done)).toEqual([false, false, false, false, true, false, true])
    expect(week[week.length - 1]).toEqual({ dateKey: TODAY, done: true })
  })

  it('is entirely unchecked without logs', () => {
    const week = selectHabitWeek('a', buildHabitLogIndex([]), TODAY)
    expect(week).toHaveLength(7)
    expect(week.every((day) => !day.done)).toBe(true)
  })
})

describe('partitionHabits', () => {
  it('splits active and archived while preserving order', () => {
    const a = habit({ id: 'a', name: 'A' })
    const b = habit({ id: 'b', name: 'B', archived: true })
    const c = habit({ id: 'c', name: 'C' })

    const { active, archived } = partitionHabits([a, b, c])
    expect(active.map((item) => item.id)).toEqual(['a', 'c'])
    expect(archived.map((item) => item.id)).toEqual(['b'])
  })

  it('returns empty sides when nothing matches', () => {
    const onlyArchived = partitionHabits([habit({ id: 'x', name: 'X', archived: true })])
    expect(onlyArchived.active).toEqual([])
    expect(onlyArchived.archived).toHaveLength(1)
  })
})

describe('countCheckedToday', () => {
  it('counts only active habits logged today', () => {
    const habits = [
      habit({ id: 'a', name: 'A' }),
      habit({ id: 'b', name: 'B', archived: true }),
      habit({ id: 'c', name: 'C' }),
    ]
    const index = buildHabitLogIndex([log('a', TODAY), log('b', TODAY), log('c', '2026-12-03')])

    expect(countCheckedToday(habits, index, TODAY)).toBe(1)
  })
})

describe('selectHabitSummary', () => {
  it('separates counts and keeps best streak away from archived habits', () => {
    const habits = [
      habit({ id: 'a', name: 'A', currentStreak: 3 }),
      habit({ id: 'b', name: 'B', currentStreak: 9 }),
      habit({ id: 'c', name: 'C', archived: true, currentStreak: 42 }),
    ]
    const index = buildHabitLogIndex([log('a', TODAY)])

    expect(selectHabitSummary(habits, index, TODAY)).toEqual({
      active: 2,
      archived: 1,
      checkedToday: 1,
      bestStreak: 9,
    })
  })
})

describe('isMilestoneStreak', () => {
  it('is true for every listed milestone', () => {
    for (const streak of MILESTONE_STREAKS) expect(isMilestoneStreak(streak)).toBe(true)
  })

  it('is false for non-milestones and zero', () => {
    expect(isMilestoneStreak(0)).toBe(false)
    expect(isMilestoneStreak(1)).toBe(false)
    expect(isMilestoneStreak(8)).toBe(false)
    expect(isMilestoneStreak(99)).toBe(false)
  })
})
