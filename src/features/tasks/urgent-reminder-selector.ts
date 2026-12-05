import { getTaskDueBucket } from './task-selectors'
import { getWitaDateKey } from '@/shared/lib/wita-date'
import type { Task } from './task-schema'

export type UrgentTaskGroup = {
  overdue: Task[]
  highPriority: Task[]
  dueToday: Task[]
}

/**
 * Groups active tasks by urgency for the reminder modal.
 * Same priority logic as selectPriorityFocus but returns all groups without limit.
 */
export function getUrgentTasks(tasks: readonly Task[]): UrgentTaskGroup {
  const todayKey = getWitaDateKey(new Date())
  const overdue: Task[] = []
  const highPriority: Task[] = []
  const dueToday: Task[] = []

  for (const task of tasks) {
    if (task.completed) continue

    const bucket = getTaskDueBucket(task, todayKey)
    if (bucket === 'overdue') {
      overdue.push(task)
    } else if (task.priority === 'high') {
      highPriority.push(task)
    } else if (bucket === 'today') {
      dueToday.push(task)
    }
  }

  return { overdue, highPriority, dueToday }
}

/**
 * Checks if there are any urgent tasks that should trigger the reminder.
 */
export function hasUrgentTasks(tasks: readonly Task[]): boolean {
  const { overdue, highPriority, dueToday } = getUrgentTasks(tasks)
  return overdue.length > 0 || highPriority.length > 0 || dueToday.length > 0
}