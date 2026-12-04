import { describe, expect, it } from 'vitest'
import type { Task } from './task-schema'
import {
  CATEGORY_ALL,
  CATEGORY_NONE,
  countTaskFacets,
  describeTaskDue,
  getTaskCategoryKey,
  getTaskCategoryOptions,
  getTaskDueBucket,
  isTaskOverdue,
  matchesTaskFilters,
  selectVisibleTasks,
} from './task-selectors'
import type { TaskFilters } from './task-selectors'

const TODAY = '2026-12-04'

const BASE_FILTERS: TaskFilters = {
  status: 'all',
  priority: 'all',
  due: 'all',
  category: CATEGORY_ALL,
  query: '',
}

type TaskOverrides = Partial<Omit<Task, 'id'>> & { id: string }

function makeTask({ id, ...overrides }: TaskOverrides): Task {
  return {
    id,
    title: 'Tulis ringkasan mingguan',
    notes: undefined,
    priority: 'medium',
    dueDate: null,
    order: 0,
    completed: false,
    completedAt: null,
    origin: 'web',
    createdAt: '2026-12-01T02:00:00.000Z',
    updatedAt: '2026-12-01T02:00:00.000Z',
    ...overrides,
  }
}

const overdueTask = makeTask({
  id: 'a',
  dueDate: '2026-12-01',
  priority: 'high',
  category: 'Projek',
  order: 0,
})
const todayTask = makeTask({ id: 'b', dueDate: TODAY, priority: 'low', category: 'PROJEK', order: 1 })
const upcomingTask = makeTask({
  id: 'c',
  dueDate: '2026-12-09',
  notes: 'Sertakan grafik streak',
  order: 2,
})
const noDueTask = makeTask({ id: 'd', dueDate: null, order: 3 })
const doneTask = makeTask({
  id: 'e',
  dueDate: '2026-11-28',
  completed: true,
  completedAt: '2026-11-28T10:00:00.000Z',
  order: 4,
})

const TASKS = [overdueTask, todayTask, upcomingTask, noDueTask, doneTask]

describe('getTaskDueBucket', () => {
  it('splits every task into exactly one bucket', () => {
    expect(getTaskDueBucket(overdueTask, TODAY)).toBe('overdue')
    expect(getTaskDueBucket(todayTask, TODAY)).toBe('today')
    expect(getTaskDueBucket(upcomingTask, TODAY)).toBe('upcoming')
    expect(getTaskDueBucket(noDueTask, TODAY)).toBe('none')
    expect(getTaskDueBucket(doneTask, TODAY)).toBe('overdue')
  })
})

describe('isTaskOverdue', () => {
  it('ignores tasks that are already done', () => {
    expect(isTaskOverdue(overdueTask, TODAY)).toBe(true)
    expect(isTaskOverdue(doneTask, TODAY)).toBe(false)
  })
})

describe('describeTaskDue', () => {
  it('returns null when there is no due date', () => {
    expect(describeTaskDue(noDueTask, TODAY)).toBeNull()
  })

  it('distinguishes late work from work that is merely past its date', () => {
    expect(describeTaskDue(overdueTask, TODAY)).toBe('Terlambat')
    expect(describeTaskDue(doneTask, TODAY)).toBe('Lewat tenggat')
    expect(describeTaskDue(todayTask, TODAY)).toBe('Hari ini')
    expect(describeTaskDue(upcomingTask, TODAY)).toBe('9 Des 2026')
  })
})

describe('matchesTaskFilters', () => {
  it('matches on status', () => {
    expect(matchesTaskFilters(overdueTask, { ...BASE_FILTERS, status: 'active' }, TODAY)).toBe(true)
    expect(matchesTaskFilters(overdueTask, { ...BASE_FILTERS, status: 'completed' }, TODAY)).toBe(
      false,
    )
    expect(matchesTaskFilters(doneTask, { ...BASE_FILTERS, status: 'completed' }, TODAY)).toBe(true)
  })

  it('matches on priority', () => {
    expect(matchesTaskFilters(todayTask, { ...BASE_FILTERS, priority: 'low' }, TODAY)).toBe(true)
    expect(matchesTaskFilters(todayTask, { ...BASE_FILTERS, priority: 'high' }, TODAY)).toBe(false)
  })

  it('matches on due bucket', () => {
    expect(matchesTaskFilters(upcomingTask, { ...BASE_FILTERS, due: 'upcoming' }, TODAY)).toBe(true)
    expect(matchesTaskFilters(upcomingTask, { ...BASE_FILTERS, due: 'today' }, TODAY)).toBe(false)
  })

  it('searches title and notes case-insensitively, ignoring padding', () => {
    const filters = { ...BASE_FILTERS, query: '  GRAFIK  ' }
    expect(matchesTaskFilters(upcomingTask, filters, TODAY)).toBe(true)
    expect(matchesTaskFilters(overdueTask, filters, TODAY)).toBe(false)
  })

  it('treats a blank query as no query', () => {
    expect(matchesTaskFilters(overdueTask, { ...BASE_FILTERS, query: '   ' }, TODAY)).toBe(true)
  })
})

describe('selectVisibleTasks', () => {
  it('keeps repository order', () => {
    const visible = selectVisibleTasks(TASKS, BASE_FILTERS, TODAY)
    expect(visible.map((task) => task.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })

  it('combines facets', () => {
    const visible = selectVisibleTasks(
      TASKS,
      { status: 'active', priority: 'high', due: 'overdue', category: CATEGORY_ALL, query: '' },
      TODAY,
    )
    expect(visible.map((task) => task.id)).toEqual(['a'])
  })
})

describe('countTaskFacets', () => {
  it('counts a facet against the other facets, not itself', () => {
    const counts = countTaskFacets(TASKS, { ...BASE_FILTERS, status: 'active' }, TODAY)
    expect(counts.status).toEqual({ all: 5, active: 4, completed: 1 })
  })

  it('narrows the other facets when one is set', () => {
    const counts = countTaskFacets(TASKS, { ...BASE_FILTERS, priority: 'high' }, TODAY)
    expect(counts.priority).toEqual({ all: 5, low: 1, medium: 3, high: 1 })
    expect(counts.due).toEqual({ all: 1, overdue: 1, today: 0, upcoming: 0, none: 0 })
    expect(counts.status).toEqual({ all: 1, active: 1, completed: 0 })
  })

  it('narrows by the search query too', () => {
    const counts = countTaskFacets(TASKS, { ...BASE_FILTERS, query: 'grafik' }, TODAY)
    expect(counts.status).toEqual({ all: 1, active: 1, completed: 0 })
    expect(counts.due).toEqual({ all: 1, overdue: 0, today: 0, upcoming: 1, none: 0 })
  })
})

describe('getTaskCategoryKey', () => {
  it('maps missing categories to the none sentinel and lowercases the rest', () => {
    expect(getTaskCategoryKey(null)).toBe(CATEGORY_NONE)
    expect(getTaskCategoryKey(undefined)).toBe(CATEGORY_NONE)
    expect(getTaskCategoryKey('   ')).toBe(CATEGORY_NONE)
    expect(getTaskCategoryKey('Projek')).toBe('projek')
  })
})

describe('category filtering', () => {
  it('matches case-insensitively and treats both spellings as one category', () => {
    const filters = { ...BASE_FILTERS, category: 'projek' }
    expect(matchesTaskFilters(overdueTask, filters, TODAY)).toBe(true)
    expect(matchesTaskFilters(todayTask, filters, TODAY)).toBe(true)
    expect(matchesTaskFilters(noDueTask, filters, TODAY)).toBe(false)
  })

  it('selects the none sentinel for tasks without a category', () => {
    const filters = { ...BASE_FILTERS, category: CATEGORY_NONE }
    expect(matchesTaskFilters(noDueTask, filters, TODAY)).toBe(true)
    expect(matchesTaskFilters(overdueTask, filters, TODAY)).toBe(false)
  })

  it('counts each category facet against the other facets', () => {
    const counts = countTaskFacets(TASKS, BASE_FILTERS, TODAY)
    expect(counts.category[CATEGORY_ALL]).toBe(5)
    expect(counts.category.projek).toBe(2)
    expect(counts.category[CATEGORY_NONE]).toBe(3)
  })
})

describe('getTaskCategoryOptions', () => {
  it('lists distinct categories once, sorted by label', () => {
    const options = getTaskCategoryOptions([
      { ...overdueTask, category: 'Projek' },
      { ...todayTask, category: 'PROJEK' },
      { ...noDueTask, category: 'Admin' },
    ])
    expect(options.map((option) => option.label)).toEqual(['Admin', 'Projek'])
    expect(options.map((option) => option.key)).toEqual(['admin', 'projek'])
  })
})
