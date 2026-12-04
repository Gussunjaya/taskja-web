import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useId, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { springSoft } from '@/shared/motion/presets'
import { Button } from '@/shared/ui/button'
import { DEFAULT_TASK_FILTERS, useTaskFilterStore, useTaskFilters } from './task-filter-store'
import {
  CATEGORY_ALL,
  CATEGORY_NONE,
  TASK_DUE_FILTERS,
  TASK_DUE_LABELS,
  TASK_PRIORITY_FILTERS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_FILTERS,
  TASK_STATUS_LABELS,
} from './task-selectors'
import type { TaskCategoryOption, TaskFacetCounts } from './task-selectors'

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

type TaskFiltersProps = {
  counts: TaskFacetCounts
  categories: TaskCategoryOption[]
}

/** How many facets (and the search box) differ from the default view. */
function countActiveFilters(filters: ReturnType<typeof useTaskFilters>): number {
  const active =
    filters.status !== DEFAULT_TASK_FILTERS.status ||
    filters.priority !== DEFAULT_TASK_FILTERS.priority ||
    filters.due !== DEFAULT_TASK_FILTERS.due ||
    filters.category !== DEFAULT_TASK_FILTERS.category
  return (
    (active ? 1 : 0) + (filters.query.trim().length > 0 ? 1 : 0)
  )
}

export function TaskFilters({ counts, categories }: TaskFiltersProps) {
  const reduceMotion = useReducedMotion()
  const panelId = useId()
  const [open, setOpen] = useState(false)
  const filters = useTaskFilters()
  const setStatus = useTaskFilterStore((state) => state.setStatus)
  const setPriority = useTaskFilterStore((state) => state.setPriority)
  const setDue = useTaskFilterStore((state) => state.setDue)
  const setCategory = useTaskFilterStore((state) => state.setCategory)
  const setQuery = useTaskFilterStore((state) => state.setQuery)
  const reset = useTaskFilterStore((state) => state.reset)

  const activeCount = countActiveFilters(filters)

  const handleKeys = (event: KeyboardEvent<HTMLElement>): void => {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    setOpen(false)
  }

  const categoryPills = [
    { value: CATEGORY_ALL, label: 'Semua', count: counts.category[CATEGORY_ALL] ?? 0 },
    ...categories.map((option) => ({
      value: option.key,
      label: option.label,
      count: counts.category[option.key] ?? 0,
    })),
    { value: CATEGORY_NONE, label: 'Tanpa kategori', count: counts.category[CATEGORY_NONE] ?? 0 },
  ]

  return (
    <section aria-label="Filter task" className="space-y-3" onKeyDown={handleKeys}>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant={open ? 'secondary' : 'outline'}
          size="md"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
        >
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          Filter
          {activeCount > 0 ? (
            <span
              aria-label={`${activeCount} filter aktif`}
              className="tabular rounded-full bg-primary/15 px-1.5 py-0.5 text-[0.625rem] font-semibold leading-none text-primary"
            >
              {activeCount}
            </span>
          ) : null}
        </Button>

        {activeCount > 0 ? (
          <Button type="button" variant="ghost" size="sm" onClick={reset}>
            Reset filter
          </Button>
        ) : null}
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="task-filter-panel"
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : springSoft}
            className="overflow-hidden"
          >
            <div className="space-y-3 rounded-2xl border border-border bg-card-soft p-3">
              <label className="relative block">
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

                <FilterGroup legend="Kategori">
                  {categoryPills.map((pill) => (
                    <FilterPill
                      key={pill.value}
                      label={pill.label}
                      count={pill.count}
                      active={filters.category === pill.value}
                      onSelect={() => setCategory(pill.value)}
                    />
                  ))}
                </FilterGroup>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  )
}
