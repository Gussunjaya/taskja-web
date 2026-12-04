import { isHabitCheckedOn } from '@/features/habits/habits-selectors'
import { getTaskDueBucket } from '@/features/tasks/task-selectors'
import { getWitaDateKey } from '@/shared/lib/wita-date'
import type { Habit } from '@/features/habits/habit-schema'
import type { Task } from '@/features/tasks/task-schema'

/**
 * Overview reads from both feature folders. That cross-feature read is the one
 * sanctioned exception in AGENTS.md §5 — Overview is the only page that
 * summarizes tasks *and* habits, so it must see both projections. Everything it
 * needs is a pure selector, never another feature's component.
 */

export type TaskProgress = {
  /** The day's workload: open today/overdue work plus what was finished today. */
  total: number
  done: number
}

export type HabitStripItem = {
  habit: Habit
  doneToday: boolean
}

export type StreakHighlight = {
  current: number
  longest: number
}

/**
 * `completedAt` is a UTC instant; the day it counts for is the WITA day, so a
 * task finished at 23:30 WITA stays "today" instead of rolling to tomorrow.
 */
export function isTaskDoneToday(task: Task, todayKey: string): boolean {
  if (!task.completed || task.completedAt === null) return false
  return getWitaDateKey(new Date(task.completedAt)) === todayKey
}

export function selectTaskProgress(tasks: readonly Task[], todayKey: string): TaskProgress {
  let done = 0
  let open = 0

  for (const task of tasks) {
    if (isTaskDoneToday(task, todayKey)) {
      done += 1
      continue
    }

    if (task.completed) continue

    const bucket = getTaskDueBucket(task, todayKey)
    if (bucket === 'overdue' || bucket === 'today') open += 1
  }

  return { total: done + open, done }
}

/**
 * Up to `limit` active tasks: overdue first, then high priority, then due today.
 *
 * The branches are exclusive — a high-priority task due today lands in `high`
 * only — so a task can never appear twice. Within a group the repository order
 * is preserved.
 */
export function selectPriorityFocus(tasks: readonly Task[], todayKey: string, limit = 3): Task[] {
  const overdue: Task[] = []
  const high: Task[] = []
  const dueToday: Task[] = []

  for (const task of tasks) {
    if (task.completed) continue

    const bucket = getTaskDueBucket(task, todayKey)
    if (bucket === 'overdue') overdue.push(task)
    else if (task.priority === 'high') high.push(task)
    else if (bucket === 'today') dueToday.push(task)
  }

  return [...overdue, ...high, ...dueToday].slice(0, limit)
}

/** Active habits in repository order, tagged with today's check-in state. */
export function selectHabitStrip(
  habits: readonly Habit[],
  index: ReadonlyMap<string, Set<string>>,
  todayKey: string,
): HabitStripItem[] {
  return habits
    .filter((habit) => !habit.archived)
    .map((habit) => ({ habit, doneToday: isHabitCheckedOn(habit.id, todayKey, index) }))
}

/** Archived habits are excluded: they are not part of today's running streak. */
export function selectStreakHighlight(habits: readonly Habit[]): StreakHighlight {
  let current = 0
  let longest = 0

  for (const habit of habits) {
    if (habit.archived) continue
    if (habit.currentStreak > current) current = habit.currentStreak
    if (habit.longestStreak > longest) longest = habit.longestStreak
  }

  return { current, longest }
}
