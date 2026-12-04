import { AnimatePresence, motion } from 'framer-motion'
import { springSoft } from '@/shared/motion/presets'
import { TaskItem } from './task-item'
import type { Task, TaskPatch } from './task-schema'

type TaskListProps = {
  tasks: Task[]
  todayKey: string
  /** Existing category labels, threaded down to each row's edit form. */
  categories: string[]
  onToggle: (task: Task) => void
  onUpdate: (task: Task, patch: TaskPatch) => void
  onRequestDelete: (task: Task) => void
}

type Entry = { kind: 'task'; task: Task } | { kind: 'divider'; count: number }

/**
 * One list, not two. Completed tasks move *inside the same `<ul>`* past a
 * "Selesai" divider, so Framer's `layout` can animate the slide instead of
 * unmounting the row and losing it.
 */
export function TaskList({
  tasks,
  todayKey,
  categories,
  onToggle,
  onUpdate,
  onRequestDelete,
}: TaskListProps) {
  const active = tasks.filter((task) => !task.completed)
  const completed = tasks
    .filter((task) => task.completed)
    .sort((left, right) => (right.completedAt ?? '').localeCompare(left.completedAt ?? ''))

  const entries: Entry[] = [
    ...active.map<Entry>((task) => ({ kind: 'task', task })),
    ...(active.length > 0 && completed.length > 0
      ? [{ kind: 'divider' as const, count: completed.length }]
      : []),
    ...completed.map<Entry>((task) => ({ kind: 'task', task })),
  ]

  return (
    <ul role="list" className="flex flex-col">
      <AnimatePresence initial={false}>
        {entries.map((entry) =>
          entry.kind === 'divider' ? (
            <motion.li
              key="completed-divider"
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={springSoft}
              className="flex items-center gap-3 px-3 pb-1 pt-5 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
            >
              Selesai
              <span aria-hidden="true" className="h-px flex-1 bg-border" />
              <span className="tabular">{entry.count}</span>
            </motion.li>
          ) : (
            <TaskItem
              key={entry.task.id}
              task={entry.task}
              todayKey={todayKey}
              categories={categories}
              onToggle={onToggle}
              onUpdate={onUpdate}
              onRequestDelete={onRequestDelete}
            />
          ),
        )}
      </AnimatePresence>
    </ul>
  )
}
