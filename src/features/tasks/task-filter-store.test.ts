import { describe, expect, it } from 'vitest'
import { DEFAULT_TASK_FILTERS, isDefaultTaskFilters } from './task-filter-store'

describe('isDefaultTaskFilters', () => {
  it('returns true for the untouched default view', () => {
    expect(isDefaultTaskFilters(DEFAULT_TASK_FILTERS)).toBe(true)
  })

  it('returns false when any facet differs from its default', () => {
    expect(isDefaultTaskFilters({ ...DEFAULT_TASK_FILTERS, status: 'completed' })).toBe(false)
    expect(isDefaultTaskFilters({ ...DEFAULT_TASK_FILTERS, priority: 'high' })).toBe(false)
    expect(isDefaultTaskFilters({ ...DEFAULT_TASK_FILTERS, due: 'today' })).toBe(false)
    expect(isDefaultTaskFilters({ ...DEFAULT_TASK_FILTERS, category: 'Kerja' })).toBe(false)
  })

  it('treats a whitespace-only search as the default view', () => {
    expect(isDefaultTaskFilters({ ...DEFAULT_TASK_FILTERS, query: '   ' })).toBe(true)
    expect(isDefaultTaskFilters({ ...DEFAULT_TASK_FILTERS, query: 'rapikan' })).toBe(false)
  })
})
