import { Search, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { DEFAULT_TASK_FILTERS, useTaskFilterStore, useTaskFilters } from './task-filter-store'
import {
  TASK_DUE_FILTERS,
  TASK_DUE_LABELS,
  TASK_PRIORITY_FILTERS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_FILTERS,
  TASK_STATUS_LABELS,
} from './task-selectors'
import type { TaskFacetCounts } from './task-selectors'

type FilterPillProps = {
  label: string
  count: number
  active: boolean
  onSelect: () => void
}

function FilterPill({ label, count, active, onSelect }: FilterPillProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className={cn(
        'inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
        active
          ? 'border-primary/30 bg-primary-soft text-primary'
          : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
        count === 0 && !active && 'opacity-50',
      )}
    >
      {label}
      <span
        aria-hidden="true"
        className={cn(
          'tabular rounded-full px-1.5 py-0.5 text-[0.625rem] leading-none',
          active ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground',
        )}
      >
        {count}
      </span>
    </button>
  )
}

type FilterGroupProps = {
  legend: string
  children: ReactNode
}

function FilterGroup({ legend, children }: FilterGroupProps) {
  return (
    <div role="group" aria-label={legend} className="flex flex-wrap items-center gap-1.5">
      <span className="mr-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {legend}
      </span>
      {children}
    </div>
  )
}

export function TaskFilters({ counts }: { counts: TaskFacetCounts }) {
  const filters = useTaskFilters()
  const setStatus = useTaskFilterStore((state) => state.setStatus)
  const setPriority = useTaskFilterStore((state) => state.setPriority)
  const setDue = useTaskFilterStore((state) => state.setDue)
  const setQuery = useTaskFilterStore((state) => state.setQuery)
  const reset = useTaskFilterStore((state) => state.reset)

  const isDefault =
    filters.status === DEFAULT_TASK_FILTERS.status &&
    filters.priority === DEFAULT_TASK_FILTERS.priority &&
    filters.due === DEFAULT_TASK_FILTERS.due &&
    filters.query.trim().length === 0

  return (
    <section aria-label="Filter task" className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative block min-w-0 flex-1 basis-56">
          <span className="sr-only">Cari task berdasarkan judul atau catatan</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={filters.query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari judul atau catatan"
            className="h-11 w-full rounded-xl border border-border bg-card pl-9 pr-10 text-[0.8125rem] text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 [&::-webkit-search-cancel-button]:hidden"
          />
          {filters.query.length > 0 ? (
            <button
              type="button"
              aria-label="Bersihkan pencarian"
              onClick={() => setQuery('')}
              className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          ) : null}
        </label>

        {isDefault ? null : (
          <Button type="button" variant="ghost" size="sm" onClick={reset}>
            Reset filter
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-2.5">
        <FilterGroup legend="Status">
          {TASK_STATUS_FILTERS.map((value) => (
            <FilterPill
              key={value}
              label={TASK_STATUS_LABELS[value]}
              count={counts.status[value]}
              active={filters.status === value}
              onSelect={() => setStatus(value)}
            />
          ))}
        </FilterGroup>

        <FilterGroup legend="Prioritas">
          {TASK_PRIORITY_FILTERS.map((value) => (
            <FilterPill
              key={value}
              label={TASK_PRIORITY_LABELS[value]}
              count={counts.priority[value]}
              active={filters.priority === value}
              onSelect={() => setPriority(value)}
            />
          ))}
        </FilterGroup>

        <FilterGroup legend="Tenggat">
          {TASK_DUE_FILTERS.map((value) => (
            <FilterPill
              key={value}
              label={TASK_DUE_LABELS[value]}
              count={counts.due[value]}
              active={filters.due === value}
              onSelect={() => setDue(value)}
            />
          ))}
        </FilterGroup>
      </div>
    </section>
  )
}
