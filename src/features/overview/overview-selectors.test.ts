import { describe, expect, it } from 'vitest'
import { habitLogId } from '@/features/habits/habit-log-schema'
import { buildHabitLogIndex } from '@/features/habits/habits-selectors'
import type { Habit } from '@/features/habits/habit-schema'
import type { HabitLog } from '@/features/habits/habit-log-schema'
import type { Task } from '@/features/tasks/task-schema'
import {
  isTaskDoneToday,
  selectHabitStrip,
  selectPriorityFocus,
  selectStreakHighlight,
  selectTaskProgress,
} from './overview-selectors'

const TODAY = '2026-12-04'

function task(overrides: Partial<Task> & Pick<Task, 'id'>): Task {
  return {
    title: overrides.id,
    priority: 'low',
    dueDate: null,
    order: 0,
    completed: false,
    completedAt: null,
    origin: 'web',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function habit(overrides: Partial<Habit> & Pick<Habit, 'id'>): Habit {
  return {
    name: overrides.id,
    icon: 'droplet',
    color: 'sky',
    archived: false,
    currentStreak: 0,
    longestStreak: 0,
    lastCompletedDate: null,
    origin: 'web',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function log(habitId: string, dateKey: string): HabitLog {
  return {
    id: habitLogId(habitId, dateKey),
    habitId,
    dateKey,
    completed: true,
    origin: 'web',
    checkedInAt: `${dateKey}T01:00:00.000Z`,
  }
}

describe('isTaskDoneToday', () => {
  it('is true only for a completion on the WITA today', () => {
    const done = task({ id: 'a', completed: true, completedAt: '2026-12-04T05:00:00.000Z' })
    const earlier = task({ id: 'b', completed: true, completedAt: '2026-12-01T05:00:00.000Z' })

    expect(isTaskDoneToday(done, TODAY)).toBe(true)
    expect(isTaskDoneToday(earlier, TODAY)).toBe(false)
  })

  it('uses the WITA day boundary, not UTC', () => {
    // 20:00 UTC on the 3rd is 04:00 WITA on the 4th.
    const lateNight = task({
      id: 'c',
      completed: true,
      completedAt: '2026-12-03T20:00:00.000Z',
    })

    expect(isTaskDoneToday(lateNight, TODAY)).toBe(true)
  })

  it('is false for an unfinished task even with a completion stamp', () => {
    const weird = task({ id: 'd', completed: false, completedAt: '2026-12-04T05:00:00.000Z' })
    expect(isTaskDoneToday(weird, TODAY)).toBe(false)
  })
})

describe('selectTaskProgress', () => {
  it('counts overdue and due-today work, plus what was finished today', () => {
    const tasks = [
      task({ id: 'overdue', dueDate: '2026-12-01' }),
      task({ id: 'today', dueDate: TODAY }),
      task({ id: 'done-today', completed: true, completedAt: '2026-12-04T05:00:00.000Z' }),
      task({ id: 'upcoming', dueDate: '2026-12-10' }),
      task({ id: 'no-due' }),
      task({ id: 'done-earlier', completed: true, completedAt: '2026-12-01T05:00:00.000Z' }),
    ]

    expect(selectTaskProgress(tasks, TODAY)).toEqual({ total: 3, done: 1 })
  })

  it('is zero for an empty list', () => {
    expect(selectTaskProgress([], TODAY)).toEqual({ total: 0, done: 0 })
  })

  it('labels everything done once the day is clear', () => {
    const tasks = [
      task({ id: 'a', completed: true, completedAt: '2026-12-04T05:00:00.000Z' }),
      task({ id: 'b', completed: true, completedAt: '2026-12-04T06:00:00.000Z' }),
    ]

    expect(selectTaskProgress(tasks, TODAY)).toEqual({ total: 2, done: 2 })
  })
})

describe('selectPriorityFocus', () => {
  it('orders overdue, then high, then due today', () => {
    const tasks = [
      task({ id: 'due-today', dueDate: TODAY }),
      task({ id: 'high', priority: 'high' }),
      task({ id: 'overdue', dueDate: '2026-12-01' }),
    ]

    expect(selectPriorityFocus(tasks, TODAY).map((t) => t.id)).toEqual([
      'overdue',
      'high',
      'due-today',
    ])
  })

  it('keeps a high-priority task due today in a single slot', () => {
    const tasks = [task({ id: 'both', priority: 'high', dueDate: TODAY })]
    expect(selectPriorityFocus(tasks, TODAY).map((t) => t.id)).toEqual(['both'])
  })

  it('caps the list at three', () => {
    const tasks = [
      task({ id: 'o1', dueDate: '2026-12-01' }),
      task({ id: 'o2', dueDate: '2026-12-02' }),
      task({ id: 'h1', priority: 'high' }),
      task({ id: 'h2', priority: 'high' }),
    ]

    expect(selectPriorityFocus(tasks, TODAY)).toHaveLength(3)
  })

  it('ignores completed tasks and non-urgent ones', () => {
    const tasks = [
      task({ id: 'done', completed: true, completedAt: '2026-12-04T05:00:00.000Z', dueDate: TODAY }),
      task({ id: 'later', dueDate: '2026-12-20' }),
      task({ id: 'low', priority: 'low' }),
    ]

    expect(selectPriorityFocus(tasks, TODAY)).toEqual([])
  })

  it('preserves repository order inside a group', () => {
    const tasks = [
      task({ id: 'h-first', priority: 'high' }),
      task({ id: 'h-second', priority: 'high' }),
    ]

    expect(selectPriorityFocus(tasks, TODAY).map((t) => t.id)).toEqual(['h-first', 'h-second'])
  })
})

describe('selectHabitStrip', () => {
  it('tags active habits with today and drops archived ones', () => {
    const habits = [habit({ id: 'a' }), habit({ id: 'b', archived: true }), habit({ id: 'c' })]
    const index = buildHabitLogIndex([log('a', TODAY)])

    expect(selectHabitStrip(habits, index, TODAY)).toEqual([
      { habit: habits[0], doneToday: true },
      { habit: habits[2], doneToday: false },
    ])
  })
})

describe('selectStreakHighlight', () => {
  it('reports the best current and longest streaks', () => {
    const habits = [
      habit({ id: 'a', currentStreak: 4, longestStreak: 9 }),
      habit({ id: 'b', currentStreak: 7, longestStreak: 7 }),
      habit({ id: 'archived', currentStreak: 99, longestStreak: 99, archived: true }),
    ]

    expect(selectStreakHighlight(habits)).toEqual({ current: 7, longest: 9 })
  })

  it('is zero with no active habits', () => {
    expect(selectStreakHighlight([])).toEqual({ current: 0, longest: 0 })
  })
})
