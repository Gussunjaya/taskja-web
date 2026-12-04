import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import {
  HABIT_COLOR_LABELS,
  HABIT_COLOR_TOKENS,
  HABIT_ICON_COMPONENTS,
  HABIT_ICON_LABELS,
} from './habit-appearance'
import { HABIT_COLORS, HABIT_ICONS, habitDraftSchema } from './habit-schema'
import type { Habit, HabitColor, HabitIcon } from './habit-schema'

export type HabitDialogValues = {
  name: string
  icon: HabitIcon
  color: HabitColor
}

type HabitDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** `null` creates; a habit edits in place. */
  habit: Habit | null
  onSubmit: (values: HabitDialogValues) => Promise<unknown>
}

export function HabitDialog({ open, onOpenChange, habit, onSubmit }: HabitDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open ? (
          <HabitForm
            key={habit?.id ?? 'new'}
            habit={habit}
            onSubmit={onSubmit}
            onOpenChange={onOpenChange}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

type HabitFormProps = {
  habit: Habit | null
  onSubmit: (values: HabitDialogValues) => Promise<unknown>
  onOpenChange: (open: boolean) => void
}

function HabitForm({ habit, onSubmit, onOpenChange }: HabitFormProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(habit?.name ?? '')
  const [icon, setIcon] = useState<HabitIcon>(habit?.icon ?? 'droplet')
  const [color, setColor] = useState<HabitColor>(habit?.color ?? 'indigo')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    const parsed = habitDraftSchema.safeParse({ name, icon, color })

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Periksa kembali isian.')
      inputRef.current?.focus()
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      // Only the three visible fields travel; `archived` is left to the repo so
      // editing an archived habit never silently un-archives it.
      await onSubmit({ name: parsed.data.name, icon: parsed.data.icon, color: parsed.data.color })
      onOpenChange(false)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Habit gagal disimpan. Coba lagi.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={(event) => {
        void handleSubmit(event)
      }}
      className="flex min-h-0 flex-col"
    >
      <DialogBody className="overflow-y-auto pt-6">
        <DialogHeader>
          <DialogTitle>{habit ? 'Ubah habit' : 'Habit baru'}</DialogTitle>
          <DialogDescription>
            Beri nama, pilih ikon dan warna. Streak dihitung otomatis dari check-in harian.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          <div className="space-y-1.5">
            <label htmlFor="habit-name" className="text-[0.8125rem] font-medium text-foreground">
              Nama habit
            </label>
            <input
              id="habit-name"
              ref={inputRef}
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                if (error) setError(null)
              }}
              maxLength={80}
              autoComplete="off"
              aria-invalid={error !== null}
              aria-describedby={error ? 'habit-name-error' : undefined}
              placeholder="mis. Minum air 2 liter"
              className="h-11 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
            />
            {error ? (
              <p id="habit-name-error" role="alert" className="text-[0.75rem] font-medium text-destructive">
                {error}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <p id="habit-icon-label" className="text-[0.8125rem] font-medium text-foreground">
              Ikon
            </p>
            <div role="radiogroup" aria-labelledby="habit-icon-label" className="flex flex-wrap gap-2">
              {HABIT_ICONS.map((key) => {
                const Icon = HABIT_ICON_COMPONENTS[key]
                const selected = icon === key
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={HABIT_ICON_LABELS[key]}
                    onClick={() => setIcon(key)}
                    className={cn(
                      'grid size-11 place-items-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                      selected
                        ? 'border-primary bg-primary-soft text-primary'
                        : 'border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground',
                    )}
                  >
                    <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.9} />
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p id="habit-color-label" className="text-[0.8125rem] font-medium text-foreground">
              Warna
            </p>
            <div role="radiogroup" aria-labelledby="habit-color-label" className="flex flex-wrap gap-2">
              {HABIT_COLORS.map((key) => {
                const tokens = HABIT_COLOR_TOKENS[key]
                const selected = color === key
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={HABIT_COLOR_LABELS[key]}
                    onClick={() => setColor(key)}
                    className={cn(
                      'grid size-11 place-items-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                      selected ? 'border-border-strong bg-muted/60' : 'border-transparent hover:bg-muted/50',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'size-5 rounded-full bg-current ring-2 ring-offset-2 ring-offset-card transition-[box-shadow]',
                        tokens.text,
                        selected ? 'ring-current' : 'ring-transparent',
                      )}
                    />
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </DialogBody>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Batal
          </Button>
        </DialogClose>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Menyimpan…' : habit ? 'Simpan' : 'Tambah habit'}
        </Button>
      </DialogFooter>
    </form>
  )
}
