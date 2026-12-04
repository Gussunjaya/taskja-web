import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { cn } from '@/shared/lib/utils'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { addDaysToKey, formatWitaDate, getWitaDateKey, parseDateKey } from '@/shared/lib/wita-date'

const WEEKDAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const

const monthFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric',
})

const ARROW_OFFSETS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
}

type DateCursor = { year: number; month: number }

type DueDatePickerProps = {
  value: string | null
  onChange: (dateKey: string | null) => void
  /** Focusable id so a caller can label the trigger from a `<label htmlFor>`. */
  id?: string
  ariaLabel?: string
  size?: 'sm' | 'md'
  className?: string
}

function monthStartKey(cursor: DateCursor): string {
  return `${cursor.year}-${String(cursor.month).padStart(2, '0')}-01`
}

/**
 * A WITA-native calendar. Dates are `YYYY-MM-DD` keys from the start — local
 * `Date` is only used to probe weekdays, never as the source of truth, so the
 * picked day always matches the bot's day.
 */
export function DueDatePicker({
  value,
  onChange,
  id,
  ariaLabel = 'Tenggat',
  size = 'sm',
  className,
}: DueDatePickerProps) {
  const todayKey = getWitaDateKey()
  const gridRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState<DateCursor>(() => parseDateKey(value ?? todayKey))

  const moveMonth = (delta: number): void => {
    setCursor((current) => {
      const next = new Date(Date.UTC(current.year, current.month - 1 + delta, 1))
      return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1 }
    })
  }

  const handleOpenChange = (next: boolean): void => {
    // Re-centre on the current value each time it opens; no effect needed.
    if (next) setCursor(parseDateKey(value ?? todayKey))
    setOpen(next)
  }

  const select = (dateKey: string | null): void => {
    onChange(dateKey)
    setOpen(false)
  }

  const handleGridKeys = (event: KeyboardEvent<HTMLDivElement>): void => {
    const dateKey = (event.target as HTMLElement).dataset.date
    if (!dateKey) return

    const offset = ARROW_OFFSETS[event.key]
    if (offset === undefined) return

    event.preventDefault()
    const nextKey = addDaysToKey(dateKey, offset)
    const node = gridRef.current?.querySelector<HTMLElement>(`[data-date="${nextKey}"]`)

    if (node) {
      node.focus()
      return
    }

    // Crossing the month edge: re-render the grid on that month, then land focus.
    setCursor(parseDateKey(nextKey))
    requestAnimationFrame(() => {
      gridRef.current?.querySelector<HTMLElement>(`[data-date="${nextKey}"]`)?.focus()
    })
  }

  const firstWeekday = new Date(Date.UTC(cursor.year, cursor.month - 1, 1)).getUTCDay()
  const leadingBlanks = (firstWeekday + 6) % 7
  const daysInMonth = new Date(Date.UTC(cursor.year, cursor.month, 0)).getUTCDate()

  const cells: Array<string | null> = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => {
      const day = String(index + 1).padStart(2, '0')
      return `${cursor.year}-${String(cursor.month).padStart(2, '0')}-${day}`
    }),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  const weeks: Array<Array<string | null>> = []
  for (let index = 0; index < cells.length; index += 7) {
    weeks.push(cells.slice(index, index + 7))
  }

  // One tab stop inside the grid: the chosen day, else today, else the 1st.
  const focusKey =
    value ?? (todayKey.startsWith(monthStartKey(cursor).slice(0, 7)) ? todayKey : monthStartKey(cursor))

  return (
    <div className={cn('inline-flex items-center gap-1', className)}>
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <button
            type="button"
            id={id}
            aria-haspopup="dialog"
            aria-label={`${ariaLabel}: ${value ? formatWitaDate(value, todayKey) : 'tanpa tanggal'}`}
            className={cn(
              'inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card font-medium text-foreground transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
              size === 'sm' ? 'h-9 px-2.5 text-[0.75rem]' : 'h-11 px-3 text-[0.8125rem]',
              value === null && 'text-muted-foreground',
            )}
          >
            <CalendarDays aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="tabular truncate">
              {value ? formatWitaDate(value, todayKey) : 'Tanggal'}
            </span>
          </button>
        </PopoverTrigger>

        <PopoverContent className="w-[19rem] p-3" aria-label="Pilih tenggat">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => moveMonth(-1)}
              aria-label="Bulan sebelumnya"
              className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </button>
            <p aria-live="polite" className="font-display text-[0.8125rem] font-semibold">
              {monthFormatter.format(new Date(Date.UTC(cursor.year, cursor.month - 1, 1)))}
            </p>
            <button
              type="button"
              onClick={() => moveMonth(1)}
              aria-label="Bulan berikutnya"
              className="grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </div>

          <div className="mt-2 grid grid-cols-7 gap-0.5" aria-hidden="true">
            {WEEKDAY_LABELS.map((label) => (
              <span
                key={label}
                className="grid h-7 place-items-center text-[0.625rem] font-semibold uppercase tracking-wide text-muted-foreground"
              >
                {label}
              </span>
            ))}
          </div>

          <div
            ref={gridRef}
            role="grid"
            aria-label="Pilih tanggal"
            className="grid grid-cols-7 gap-0.5"
            onKeyDown={handleGridKeys}
          >
            {weeks.map((week, weekIndex) => (
              <div role="row" key={`week-${weekIndex}`} className="contents">
                {week.map((dateKey, dayIndex) =>
                  dateKey === null ? (
                    <span
                      key={`blank-${weekIndex}-${dayIndex}`}
                      role="gridcell"
                      aria-hidden="true"
                      className="size-10"
                    />
                  ) : (
                    <button
                      key={dateKey}
                      type="button"
                      role="gridcell"
                      data-date={dateKey}
                      tabIndex={dateKey === focusKey ? 0 : -1}
                      aria-selected={value === dateKey}
                      aria-current={dateKey === todayKey ? 'date' : undefined}
                      aria-label={formatWitaDate(dateKey, todayKey)}
                      onClick={() => select(dateKey)}
                      className={cn(
                        'tabular grid size-10 place-items-center rounded-xl text-[0.8125rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                        value === dateKey
                          ? 'bg-primary text-primary-foreground'
                          : 'text-foreground hover:bg-muted',
                        value !== dateKey &&
                          dateKey === todayKey &&
                          'ring-1 ring-inset ring-primary/40',
                      )}
                    >
                      {parseDateKey(dateKey).day}
                    </button>
                  ),
                )}
              </div>
            ))}
          </div>

          <div className="mt-2 flex items-center gap-1.5 border-t border-border pt-2">
            <button
              type="button"
              onClick={() => select(todayKey)}
              className="flex-1 rounded-lg px-2 py-2 text-[0.75rem] font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              Hari ini
            </button>
            <button
              type="button"
              onClick={() => select(addDaysToKey(todayKey, 1))}
              className="flex-1 rounded-lg px-2 py-2 text-[0.75rem] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              Besok
            </button>
            <button
              type="button"
              onClick={() => select(null)}
              className="flex-1 rounded-lg px-2 py-2 text-[0.75rem] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              Tanpa
            </button>
          </div>
        </PopoverContent>
      </Popover>

      {value !== null ? (
        <button
          type="button"
          aria-label="Hapus tenggat"
          onClick={() => onChange(null)}
          className="grid size-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      ) : null}
    </div>
  )
}
