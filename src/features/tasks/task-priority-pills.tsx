import { cn } from '@/shared/lib/utils'
import type { TaskPriority } from './task-schema'

export const TASK_PRIORITY_ORDER: readonly TaskPriority[] = ['low', 'medium', 'high']

export const TASK_PRIORITY_LABEL: Record<TaskPriority, string> = {
  low: 'Rendah',
  medium: 'Sedang',
  high: 'Tinggi',
}

const DOT_STYLE: Record<TaskPriority, string> = {
  low: 'bg-muted-foreground/50',
  medium: 'bg-primary',
  high: 'bg-warning',
}

const ACTIVE_STYLE: Record<TaskPriority, string> = {
  low: 'border-border-strong bg-muted text-foreground',
  medium: 'border-primary/30 bg-primary-soft text-primary',
  high: 'border-warning/30 bg-warning-soft text-warning',
}

type TaskPriorityPillsProps = {
  value: TaskPriority
  onChange: (priority: TaskPriority) => void
  /** Distinguishes the two pickers that can be on screen at once. */
  label?: string
  className?: string
}

/** One control, used by Quick-Add and by inline edit, so priority always looks the same. */
export function TaskPriorityPills({
  value,
  onChange,
  label = 'Prioritas',
  className,
}: TaskPriorityPillsProps) {
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap items-center gap-1.5', className)}>
      {TASK_PRIORITY_ORDER.map((priority) => {
        const active = priority === value
        return (
          <button
            key={priority}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(priority)}
            className={cn(
              'inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
              active
                ? ACTIVE_STYLE[priority]
                : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <span aria-hidden="true" className={cn('size-1.5 rounded-full', DOT_STYLE[priority])} />
            {TASK_PRIORITY_LABEL[priority]}
          </button>
        )
      })}
    </div>
  )
}
