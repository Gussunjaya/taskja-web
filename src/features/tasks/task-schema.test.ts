import { describe, expect, it } from 'vitest'
import { taskDraftSchema, taskSchema } from './task-schema'
import type { TaskDraft } from './task-schema'

const draft: TaskDraft = {
  title: 'Rapikan backlog taskja-bot',
  priority: 'medium',
  dueDate: null,
  order: 0,
}

const record = {
  ...draft,
  id: '0f0e7f1c-6f0a-4b1e-9d3a-3c2b1a0f9e8d',
  notes: 'Mulai dari isu yang paling lama.',
  completed: false,
  completedAt: null,
  origin: 'web' as const,
  createdAt: '2026-12-04T01:41:00.000Z',
  updatedAt: '2026-12-04T01:41:00.000Z',
}

describe('taskDraftSchema', () => {
  it('accepts a minimal draft', () => {
    expect(taskDraftSchema.parse(draft)).toEqual(draft)
  })

  it('trims surrounding whitespace from the title', () => {
    expect(taskDraftSchema.parse({ ...draft, title: '  Cek kuota Spark  ' }).title).toBe('Cek kuota Spark')
  })

  it('rejects an empty title', () => {
    expect(taskDraftSchema.safeParse({ ...draft, title: '' }).success).toBe(false)
  })

  it('rejects a whitespace-only title', () => {
    expect(taskDraftSchema.safeParse({ ...draft, title: '    ' }).success).toBe(false)
  })

  it('accepts a 160-character title and rejects 161', () => {
    expect(taskDraftSchema.safeParse({ ...draft, title: 'a'.repeat(160) }).success).toBe(true)
    expect(taskDraftSchema.safeParse({ ...draft, title: 'a'.repeat(161) }).success).toBe(false)
  })

  it('rejects an unknown priority', () => {
    expect(taskDraftSchema.safeParse({ ...draft, priority: 'urgent' }).success).toBe(false)
  })

  it('accepts a real WITA date key', () => {
    expect(taskDraftSchema.safeParse({ ...draft, dueDate: '2026-12-04' }).success).toBe(true)
  })

  it('rejects an impossible calendar day', () => {
    expect(taskDraftSchema.safeParse({ ...draft, dueDate: '2026-02-30' }).success).toBe(false)
  })

  it('rejects a timestamp where a date key belongs', () => {
    expect(taskDraftSchema.safeParse({ ...draft, dueDate: '2026-12-04T00:00:00Z' }).success).toBe(false)
  })

  it('rejects a non-finite order', () => {
    expect(taskDraftSchema.safeParse({ ...draft, order: Number.NaN }).success).toBe(false)
    expect(taskDraftSchema.safeParse({ ...draft, order: Number.POSITIVE_INFINITY }).success).toBe(false)
  })

  it('rejects notes longer than 1000 characters', () => {
    expect(taskDraftSchema.safeParse({ ...draft, notes: 'a'.repeat(1001) }).success).toBe(false)
  })

  it('accepts a category and a null category', () => {
    expect(taskDraftSchema.safeParse({ ...draft, category: 'Projek' }).success).toBe(true)
    expect(taskDraftSchema.safeParse({ ...draft, category: null }).success).toBe(true)
  })

  it('trims the category', () => {
    expect(taskDraftSchema.parse({ ...draft, category: '  Tugas Sekolah  ' }).category).toBe(
      'Tugas Sekolah',
    )
  })

  it('accepts a 40-character category and rejects 41', () => {
    expect(taskDraftSchema.safeParse({ ...draft, category: 'a'.repeat(40) }).success).toBe(true)
    expect(taskDraftSchema.safeParse({ ...draft, category: 'a'.repeat(41) }).success).toBe(false)
  })
})

describe('taskSchema', () => {
  it('accepts a full stored record', () => {
    expect(taskSchema.parse(record)).toEqual(record)
  })

  it('requires a boolean completed flag', () => {
    expect(taskSchema.safeParse({ ...record, completed: 'yes' }).success).toBe(false)
  })

  it('requires completedAt to be a timestamp or null', () => {
    expect(taskSchema.safeParse({ ...record, completedAt: 'kemarin' }).success).toBe(false)
  })

  it('rejects an unknown origin', () => {
    expect(taskSchema.safeParse({ ...record, origin: 'mobile' }).success).toBe(false)
  })

  it('rejects a missing updatedAt', () => {
    const withoutTimestamp: Record<string, unknown> = { ...record }
    delete withoutTimestamp.updatedAt
    expect(taskSchema.safeParse(withoutTimestamp).success).toBe(false)
  })
})
