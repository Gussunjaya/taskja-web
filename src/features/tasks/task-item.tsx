import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CalendarDays, Pencil, Tag, Trash2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/utils'
import { springSnappy, springSoft } from '@/shared/motion/presets'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { DiscordSyncBadge } from '@/shared/ui/discord-sync-badge'
import { DueDatePicker } from './due-date-picker'
import { SpringCheckbox } from './spring-checkbox'
import { TASK_PRIORITY_LABEL } from './task-priority'
import { TaskPriorityPills } from './task-priority-pills'
import { describeTaskDue, isTaskOverdue } from './task-selectors'
import type { Task, TaskPatch, TaskPriority } from './task-schema'

const PRIORITY_BADGE = {
  low: 'neutral',
  medium: 'primary',
  high: 'warning',
} as const

/**
 * How long the strike takes to draw before the row is allowed to slide into the
 * "Selesai" group, so the two read as two beats: strike, then move.
 */
const STRIKE_DRAW_MS = 400

type TaskItemProps = {
  task: Task
  todayKey: string
  /** Existing category labels, offered as suggestions while editing. */
  categories: string[]
  onToggle: (task: Task) => void
  onUpdate: (task: Task, patch: TaskPatch) => void
  onRequestDelete: (task: Task) => void
}

export function TaskItem({
  task,
  todayKey,
  categories,
  onToggle,
  onUpdate,
  onRequestDelete,
}: TaskItemProps) {
  const reduceMotion = useReducedMotion()
  const titleRef = useRef<HTMLInputElement>(null)
  const categoryListId = useId()
  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState(task.title)
  const [notes, setNotes] = useState(task.notes ?? '')
  const [priority, setPriority] = useState<TaskPriority>(task.priority)
  const [dueDate, setDueDate] = useState<string | null>(task.dueDate)
  const [category, setCategory] = useState(task.category ?? '')
  const [error, setError] = useState<string | null>(null)
  const [pendingComplete, setPendingComplete] = useState(false)
  const strikeTimer = useRef<number | null>(null)

  useEffect(() => {
    if (isEditing) titleRef.current?.focus()
  }, [isEditing])

  useEffect(() => {
    return () => {
      if (strikeTimer.current !== null) window.clearTimeout(strikeTimer.current)
    }
  }, [])

  const startEditing = (): void => {
    setTitle(task.title)
    setNotes(task.notes ?? '')
    setPriority(task.priority)
    setDueDate(task.dueDate)
    setCategory(task.category ?? '')
    setError(null)
    setIsEditing(true)
  }

  const closeEditing = (): void => {
    setIsEditing(false)
    setError(null)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const trimmed = title.trim()

    if (trimmed.length === 0) {
      setError('Judul task tidak boleh kosong.')
      titleRef.current?.focus()
      return
    }

    onUpdate(task, {
      title: trimmed,
      notes: notes.trim(),
      priority,
      dueDate,
      category: category.trim() === '' ? null : category.trim(),
    })
    closeEditing()
  }

  const handleFormKeys = (event: KeyboardEvent<HTMLFormElement>): void => {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    closeEditing()
  }

  // The strike is shown the instant the box is checked, but the data commit
  // (which reorders the row into "Selesai") waits for the draw to finish, so the
  // two read as separate beats: strike first, then the row slides.
  const struck = task.completed || pendingComplete

  const handleToggleComplete = (): void => {
    if (pendingComplete) return
    if (task.completed || reduceMotion) {
      onToggle(task)
      return
    }
    setPendingComplete(true)
    strikeTimer.current = window.setTimeout(() => {
      onToggle(task)
      setPendingComplete(false)
      strikeTimer.current = null
    }, STRIKE_DRAW_MS)
  }

  const overdue = isTaskOverdue(task, todayKey)
  const dueLabel = describeTaskDue(task, todayKey)

  return (
    <motion.li
      layout
      transition={springSoft}
      className={cn(
        'group relative flex items-start gap-1 rounded-2xl border border-transparent px-1 py-1 transition-colors',
        'hover:border-border/80 hover:bg-card-soft',
        isEditing && 'border-border bg-card-soft',
      )}
    >
      <SpringCheckbox
        checked={struck}
        onChange={handleToggleComplete}
        label={`Tandai "${task.title}" sebagai ${struck ? 'belum selesai' : 'selesai'}`}
      />

      <div className="min-w-0 flex-1 pt-2.5">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <span className="relative inline-block max-w-full">
              <span
                className={cn(
                  'break-words text-[0.875rem] font-medium leading-snug transition-colors duration-300',
                  struck ? 'text-muted-foreground' : 'text-foreground',
                )}
              >
                {task.title}
              </span>
              {/*
               * A single hairline that draws left → right on check (springSnappy)
               * and retracts on undo. One bar, one colour: no duplicated text, so
               * the title stays crisp and readable instead of looking double-scratched.
               */}
              <motion.span
                aria-hidden="true"
                initial={false}
                className="pointer-events-none absolute left-0 right-0 top-[calc(50%-0.75px)] h-[1.5px] rounded-full bg-muted-foreground/70"
                style={{ originX: 0 }}
                animate={{ scaleX: struck ? 1 : 0 }}
                transition={reduceMotion ? { duration: 0 } : springSnappy}
              />
            </span>

            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <Badge variant={PRIORITY_BADGE[task.priority]}>{TASK_PRIORITY_LABEL[task.priority]}</Badge>

              {task.category ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[0.6875rem] font-medium text-muted-foreground">
                  <Tag aria-hidden="true" className="size-3" />
                  {task.category}
                </span>
              ) : null}

              {dueLabel ? (
                <span
                  className={cn(
                    'tabular inline-flex items-center gap-1 text-[0.6875rem] font-medium text-muted-foreground',
                    overdue && 'font-semibold text-destructive',
                  )}
                >
                  <CalendarDays aria-hidden="true" className="size-3" />
                  {dueLabel}
                </span>
              ) : null}

              <DiscordSyncBadge origin={task.origin} updatedAt={task.updatedAt} />
            </div>

            {task.notes ? (
              <p className="mt-1 line-clamp-1 text-[0.75rem] leading-relaxed text-muted-foreground">
                {task.notes}
              </p>
            ) : null}
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Ubah "${task.title}"`}
            aria-expanded={isEditing}
            onClick={() => (isEditing ? closeEditing() : startEditing())}
            className="shrink-0 text-muted-foreground opacity-100 transition-transform hover:scale-110 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
          >
            <Pencil aria-hidden="true" className="size-4" />
          </Button>
        </div>

        <AnimatePresence initial={false}>
          {isEditing ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={reduceMotion ? { duration: 0 } : springSoft}
              className="overflow-hidden"
            >
              <form
                onSubmit={handleSubmit}
                onKeyDown={handleFormKeys}
                className="mb-1 mt-2 space-y-2.5 border-t border-border pt-3"
              >
                <div>
                  <label htmlFor={`${task.id}-title`} className="sr-only">
                    Judul task
                  </label>
                  <input
                    id={`${task.id}-title`}
                    ref={titleRef}
                    value={title}
                    onChange={(event) => {
                      setTitle(event.target.value)
                      if (error) setError(null)
                    }}
                    aria-invalid={error !== null}
                    aria-describedby={error ? `${task.id}-title-error` : undefined}
                    className="h-11 w-full rounded-xl border border-border bg-card px-3 text-[0.875rem] text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                    placeholder="Judul task"
                  />
                  {error ? (
                    <p
                      id={`${task.id}-title-error`}
                      role="alert"
                      className="mt-1 text-[0.75rem] font-medium text-destructive"
                    >
                      {error}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor={`${task.id}-notes`} className="sr-only">
                    Catatan task
                  </label>
                  <textarea
                    id={`${task.id}-notes`}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    rows={2}
                    placeholder="Catatan (opsional)"
                    className="w-full resize-none rounded-xl border border-border bg-card px-3 py-2 text-[0.8125rem] leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <TaskPriorityPills value={priority} onChange={setPriority} label="Prioritas task" />
                  <DueDatePicker
                    value={dueDate}
                    onChange={setDueDate}
                    size="md"
                    ariaLabel="Tenggat task"
                  />
                </div>

                <div>
                  <label htmlFor={`${categoryListId}-category`} className="sr-only">
                    Kategori task
                  </label>
                  <input
                    id={`${categoryListId}-category`}
                    list={categoryListId}
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    maxLength={40}
                    placeholder="Kategori (opsional)"
                    autoComplete="off"
                    className="w-full rounded-xl border border-border bg-card px-3 py-2 text-[0.8125rem] text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                  />
                  <datalist id={categoryListId}>
                    {categories.map((label) => (
                      <option key={label} value={label} />
                    ))}
                  </datalist>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <Button type="submit" size="sm">
                    Simpan
                  </Button>
                  <Button type="button" variant="ghost" size="sm" onClick={closeEditing}>
                    Batal
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="ml-auto text-destructive hover:bg-destructive-soft hover:text-destructive"
                    onClick={() => {
                      closeEditing()
                      onRequestDelete(task)
                    }}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                    Hapus
                  </Button>
                </div>
              </form>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.li>
  )
}
