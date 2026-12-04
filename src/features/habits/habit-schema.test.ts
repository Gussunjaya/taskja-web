import { describe, expect, it } from 'vitest'
import { habitDraftSchema, habitSchema } from './habit-schema'
import type { HabitDraft } from './habit-schema'

const draft: HabitDraft = {
  name: 'Minum air 2 liter',
  icon: 'droplet',
  color: 'emerald',
}

const record = {
  ...draft,
  id: '8a1f2b3c-4d5e-6f70-8a9b-0c1d2e3f4a5b',
  archived: false,
  currentStreak: 9,
  longestStreak: 12,
  lastCompletedDate: '2026-12-04',
  origin: 'web' as const,
  createdAt: '2026-11-20T01:00:00.000Z',
  updatedAt: '2026-12-04T01:41:00.000Z',
}

describe('habitDraftSchema', () => {
  it('accepts a minimal draft and defaults archived to false', () => {
    expect(habitDraftSchema.parse(draft)).toEqual({ ...draft, archived: false })
  })

  it('trims the name', () => {
    expect(habitDraftSchema.parse({ ...draft, name: '  Jalan pagi ' }).name).toBe('Jalan pagi')
  })

  it('rejects an empty name', () => {
    expect(habitDraftSchema.safeParse({ ...draft, name: '   ' }).success).toBe(false)
  })

  it('accepts an 80-character name and rejects 81', () => {
    expect(habitDraftSchema.safeParse({ ...draft, name: 'a'.repeat(80) }).success).toBe(true)
    expect(habitDraftSchema.safeParse({ ...draft, name: 'a'.repeat(81) }).success).toBe(false)
  })

  it('rejects an icon outside the curated map', () => {
    expect(habitDraftSchema.safeParse({ ...draft, icon: 'rocket' }).success).toBe(false)
  })

  it('rejects a colour outside the curated palette', () => {
    expect(habitDraftSchema.safeParse({ ...draft, color: '#ff00ff' }).success).toBe(false)
  })
})

describe('habitSchema', () => {
  it('accepts a full stored record', () => {
    expect(habitSchema.parse(record)).toEqual(record)
  })

  it('rejects a negative current streak', () => {
    expect(habitSchema.safeParse({ ...record, currentStreak: -1 }).success).toBe(false)
  })

  it('rejects a fractional streak', () => {
    expect(habitSchema.safeParse({ ...record, currentStreak: 2.5 }).success).toBe(false)
  })

  it('rejects a longest streak shorter than the current streak', () => {
    expect(habitSchema.safeParse({ ...record, currentStreak: 9, longestStreak: 8 }).success).toBe(false)
  })

  it('accepts equal current and longest streaks', () => {
    expect(habitSchema.safeParse({ ...record, currentStreak: 9, longestStreak: 9 }).success).toBe(true)
  })

  it('accepts a null lastCompletedDate for a brand-new habit', () => {
    expect(habitSchema.safeParse({ ...record, currentStreak: 0, lastCompletedDate: null }).success).toBe(true)
  })

  it('rejects a malformed lastCompletedDate', () => {
    expect(habitSchema.safeParse({ ...record, lastCompletedDate: '04/12/2026' }).success).toBe(false)
  })
})
