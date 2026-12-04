import { formatWitaDate } from '@/shared/lib/wita-date'
import type { Task, TaskPriority } from './task-schema'

export type TaskStatusFilter = 'all' | 'active' | 'completed'
export type TaskPriorityFilter = 'all' | TaskPriority
export type TaskDueFilter = 'all' | 'overdue' | 'today' | 'upcoming' | 'none'

export type TaskFilters = {
  status: TaskStatusFilter
  priority: TaskPriorityFilter
  due: TaskDueFilter
  /** Free-text match over title and notes. */
  query: string
}

export const TASK_STATUS_FILTERS: readonly TaskStatusFilter[] = ['all', 'active', 'completed']
export const TASK_PRIORITY_FILTERS: readonly TaskPriorityFilter[] = [
  'all',
  'low',
  'medium',
  'high',
]
export const TASK_DUE_FILTERS: readonly TaskDueFilter[] = [
  'all',
  'overdue',
  'today',
  'upcoming',
  'none',
]

export const TASK_STATUS_LABELS: Record<TaskStatusFilter, string> = {
  all: 'Semua',
  active: 'Aktif',
  completed: 'Selesai',
}

export const TASK_PRIORITY_LABELS: Record<TaskPriorityFilter, string> = {
  all: 'Semua',
  low: 'Rendah',
  medium: 'Sedang',
  high: 'Tinggi',
}

export const TASK_DUE_LABELS: Record<TaskDueFilter, string> = {
  all: 'Semua',
  overdue: 'Terlambat',
  today: 'Hari ini',
  upcoming: 'Mendatang',
  none: 'Tanpa tenggat',
}

/**
 * Which single due bucket a task belongs to. Every task lands in exactly one,
 * so the counts always add up to the list the user is looking at.
 */
export function getTaskDueBucket(task: Task, todayKey: string): Exclude<TaskDueFilter, 'all'> {
  if (task.dueDate === null) return 'none'
  if (task.dueDate === todayKey) return 'today'

  // Date keys are zero-padded ISO days, so a string compare is a day compare.
  return task.dueDate < todayKey ? 'overdue' : 'upcoming'
}

/** Only unfinished work can be late — the label is about what is still owed. */
export function isTaskOverdue(task: Task, todayKey: string): boolean {
  return !task.completed && getTaskDueBucket(task, todayKey) === 'overdue'
}

/** `Hari ini` / `Besok` / `9 Des 2026` / `Terlambat` for the row chip. */
export function describeTaskDue(task: Task, todayKey: string): string | null {
  const bucket = getTaskDueBucket(task, todayKey)
  if (bucket === 'none') return null
  if (bucket === 'today') return 'Hari ini'
  if (bucket === 'upcoming') return task.dueDate === null ? null : formatWitaDate(task.dueDate, todayKey)
  return task.completed ? 'Lewat tenggat' : 'Terlambat'
}

function matchesQuery(task: Task, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (needle.length === 0) return true
  if (task.title.toLowerCase().includes(needle)) return true
  return task.notes?.toLowerCase().includes(needle) ?? false
}

function matchesStatus(task: Task, status: TaskStatusFilter): boolean {
  if (status === 'all') return true
  return status === 'completed' ? task.completed : !task.completed
}

function matchesPriority(task: Task, priority: TaskPriorityFilter): boolean {
  return priority === 'all' || task.priority === priority
}

function matchesDue(task: Task, due: TaskDueFilter, todayKey: string): boolean {
  return due === 'all' || getTaskDueBucket(task, todayKey) === due
}

export function matchesTaskFilters(task: Task, filters: TaskFilters, todayKey: string): boolean {
  return (
    matchesStatus(task, filters.status) &&
    matchesPriority(task, filters.priority) &&
    matchesDue(task, filters.due, todayKey) &&
    matchesQuery(task, filters.query)
  )
}

/** Visible tasks keep the repository order (manual `order`, then creation). */
export function selectVisibleTasks(
  tasks: readonly Task[],
  filters: TaskFilters,
  todayKey: string,
): Task[] {
  return tasks.filter((task) => matchesTaskFilters(task, filters, todayKey))
}

type Facet = keyof TaskFilters

function matchesEveryFacetExcept(
  task: Task,
  filters: TaskFilters,
  todayKey: string,
  skip: Facet,
): boolean {
  if (skip !== 'status' && !matchesStatus(task, filters.status)) return false
  if (skip !== 'priority' && !matchesPriority(task, filters.priority)) return false
  if (skip !== 'due' && !matchesDue(task, filters.due, todayKey)) return false
  if (skip !== 'query' && !matchesQuery(task, filters.query)) return false
  return true
}

export type TaskFacetCounts = {
  status: Record<TaskStatusFilter, number>
  priority: Record<TaskPriorityFilter, number>
  due: Record<TaskDueFilter, number>
}

/**
 * Counts each pill against the *other* active facets, the way faceted search
 * is expected to behave: a number only ever describes what selecting it shows.
 */
export function countTaskFacets(
  tasks: readonly Task[],
  filters: TaskFilters,
  todayKey: string,
): TaskFacetCounts {
  const counts: TaskFacetCounts = {
    status: { all: 0, active: 0, completed: 0 },
    priority: { all: 0, low: 0, medium: 0, high: 0 },
    due: { all: 0, overdue: 0, today: 0, upcoming: 0, none: 0 },
  }

  for (const task of tasks) {
    if (matchesEveryFacetExcept(task, filters, todayKey, 'status')) {
      counts.status.all += 1
      counts.status[task.completed ? 'completed' : 'active'] += 1
    }

    if (matchesEveryFacetExcept(task, filters, todayKey, 'priority')) {
      counts.priority.all += 1
      counts.priority[task.priority] += 1
    }

    if (matchesEveryFacetExcept(task, filters, todayKey, 'due')) {
      counts.due.all += 1
      counts.due[getTaskDueBucket(task, todayKey)] += 1
    }
  }

  return counts
}
