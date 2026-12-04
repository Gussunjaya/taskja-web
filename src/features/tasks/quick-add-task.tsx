import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { springSoft } from '@/shared/motion/presets'
import { Button } from '@/shared/ui/button'
import { DueDatePicker } from './due-date-picker'
import { TaskPriorityPills } from './task-priority-pills'
import type { TaskDraft, TaskPriority } from './task-schema'

type QuickAddTaskProps = {
  /** `max(order) + 1`, computed by the page so the new row lands at the end. */
  nextOrder: number
  /** Existing category labels, offered as suggestions — the owner can still type a new one. */
  categories: string[]
  onCreate: (draft: TaskDraft) => Promise<unknown>
}

/**
 * One line by default, a small form on focus. `Escape` collapses and clears,
 * `Enter` submits, and a failed write keeps the typed text so nothing is lost.
 */
export function QuickAddTask({ nextOrder, categories, onCreate }: QuickAddTaskProps) {
  const reduceMotion = useReducedMotion()
  const inputRef = useRef<HTMLInputElement>(null)
  const categoryListId = useId()
  const [expanded, setExpanded] = useState(false)
  const [title, setTitle] = useState('')
  const [notes, setNotes] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [dueDate, setDueDate] = useState<string | null>(null)
  const [category, setCategory] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const reset = (): void => {
    setTitle('')
    setNotes('')
    setPriority('medium')
    setDueDate(null)
    setCategory('')
    setError(null)
  }

  const collapse = (): void => {
    reset()
    setExpanded(false)
    inputRef.current?.blur()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    const trimmed = title.trim()

    if (trimmed.length === 0) {
      setError('Tulis judul task dulu, ya.')
      inputRef.current?.focus()
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      await onCreate({
        title: trimmed,
        notes: notes.trim(),
        priority,
        dueDate,
        category: category.trim() === '' ? null : category.trim(),
        order: nextOrder,
      })
      setTitle('')
      setNotes('')
      setPriority('medium')
      setDueDate(null)
      setCategory('')
      setExpanded(false)
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Task gagal disimpan. Periksa koneksi lalu coba lagi.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleKeys = (event: KeyboardEvent<HTMLFormElement>): void => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    if (expanded || title.length > 0) collapse()
  }

  return (
    <motion.form
      layout
      onSubmit={(event) => {
        void handleSubmit(event)
      }}
      onKeyDown={handleKeys}
      aria-label="Tambah task cepat"
      className="bento p-3 sm:p-4"
    >
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="hidden size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary sm:grid"
        >
          <Plus className="size-[18px]" />
        </span>

        <input
          ref={inputRef}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value)
            if (error) setError(null)
          }}
          onFocus={() => setExpanded(true)}
          aria-label="Judul task baru"
          aria-invalid={error !== null}
          aria-describedby={error ? 'quick-add-error' : undefined}
          maxLength={160}
          placeholder="Tambah task baru…"
          autoComplete="off"
          className="h-11 min-w-0 flex-1 rounded-lg bg-transparent px-1 text-[0.9375rem] font-medium text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none"
        />

        <Button type="submit" size="md" disabled={submitting} className="shrink-0">
          {submitting ? 'Menyimpan…' : 'Tambah'}
        </Button>
      </div>

      <AnimatePresence initial={false}>
        {expanded ? (
          <motion.div
            key="quick-add-details"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : springSoft}
            className="overflow-hidden"
          >
            <div className="space-y-2.5 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <TaskPriorityPills
                  value={priority}
                  onChange={setPriority}
                  label="Prioritas task baru"
                />
                <DueDatePicker
                  value={dueDate}
                  onChange={setDueDate}
                  size="md"
                  ariaLabel="Tenggat task baru"
                />
              </div>

              <div>
                <label htmlFor={`${categoryListId}-category`} className="sr-only">
                  Kategori task baru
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

              <label className="block">
                <span className="sr-only">Catatan task baru</span>
                <textarea
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  rows={2}
                  maxLength={1000}
                  placeholder="Catatan (opsional)"
                  className="w-full resize-none rounded-xl border border-border bg-card px-3 py-2 text-[0.8125rem] leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                />
              </label>

              <p className="text-[0.6875rem] text-muted-foreground">
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[0.625rem] font-semibold">
                  Enter
                </kbd>{' '}
                untuk menyimpan ·{' '}
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[0.625rem] font-semibold">
                  Esc
                </kbd>{' '}
                untuk menutup
              </p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {error ? (
        <p id="quick-add-error" role="alert" className="mt-2 px-1 text-[0.75rem] font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </motion.form>
  )
}
