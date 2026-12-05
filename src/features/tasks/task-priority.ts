import type { TaskPriority } from './task-schema'

/** Render order for the priority pills — low → high. */
export const TASK_PRIORITY_ORDER: readonly TaskPriority[] = ['low', 'medium', 'high']

/** Indonesian labels for the one shared priority control. */
export const TASK_PRIORITY_LABEL: Record<TaskPriority, string> = {
  low: 'Rendah',
  medium: 'Sedang',
  high: 'Tinggi',
}
