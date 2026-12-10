import { create } from 'zustand'
import { useShallow } from 'zustand/react/shallow'
import { CATEGORY_ALL } from './task-selectors'
import type { TaskDueFilter, TaskFilters, TaskPriorityFilter, TaskStatusFilter } from './task-selectors'

export const DEFAULT_TASK_FILTERS: TaskFilters = {
  status: 'active',
  priority: 'all',
  due: 'all',
  category: CATEGORY_ALL,
  query: '',
}

/** True when the view is untouched: every facet at its default (search included). */
export function isDefaultTaskFilters(filters: TaskFilters): boolean {
  return (
    filters.status === DEFAULT_TASK_FILTERS.status &&
    filters.priority === DEFAULT_TASK_FILTERS.priority &&
    filters.due === DEFAULT_TASK_FILTERS.due &&
    filters.category === DEFAULT_TASK_FILTERS.category &&
    filters.query.trim() === ''
  )
}

type TaskFilterState = TaskFilters & {
  setStatus: (status: TaskStatusFilter) => void
  setPriority: (priority: TaskPriorityFilter) => void
  setDue: (due: TaskDueFilter) => void
  setCategory: (category: string) => void
  setQuery: (query: string) => void
  reset: () => void
}

/**
 * Session-only filter state. It is deliberately *not* persisted: opening the
 * app should always show the working list, not last week's narrow search.
 * Product data never lives here — only view state.
 */
export const useTaskFilterStore = create<TaskFilterState>()((set) => ({
  ...DEFAULT_TASK_FILTERS,
  setStatus: (status) => set({ status }),
  setPriority: (priority) => set({ priority }),
  setDue: (due) => set({ due }),
  setCategory: (category) => set({ category }),
  setQuery: (query) => set({ query }),
  reset: () => set(DEFAULT_TASK_FILTERS),
}))

/** Selector hook so a component re-renders only for the filters it reads. */
export function useTaskFilters(): TaskFilters {
  return useTaskFilterStore(
    useShallow((state) => ({
      status: state.status,
      priority: state.priority,
      due: state.due,
      category: state.category,
      query: state.query,
    })),
  )
}
