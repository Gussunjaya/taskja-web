import { describe, expect, it } from 'vitest'
import { habitLogId, habitLogSchema, parseHabitLogId } from './habit-log-schema'

const habitId = '8a1f2b3c-4d5e-6f70-8a9b-0c1d2e3f4a5b'
const dateKey = '2026-12-04'
const id = `${habitId}_${dateKey}`

const log = {
  id,
  habitId,
  dateKey,
  completed: true,
  origin: 'web' as const,
  checkedInAt: '2026-12-04T01:41:00.000Z',
}

describe('habitLogId', () => {
  it('builds the deterministic document id', () => {
    expect(habitLogId(habitId, dateKey)).toBe(id)
  })

  it('is stable regardless of call order and repeats', () => {
    expect(habitLogId(habitId, dateKey)).toBe(habitLogId(habitId, dateKey))
  })

  it('refuses an invalid date key', () => {
    expect(() => habitLogId(habitId, '2026-02-30')).toThrow(RangeError)
  })
})

describe('parseHabitLogId', () => {
  it('recovers both halves of a valid id', () => {
    expect(parseHabitLogId(id)).toEqual({ habitId, dateKey })
  })

  it('splits on the last underscore so a habit id may contain one', () => {
    expect(parseHabitLogId(`tim_a_${dateKey}`)).toEqual({ habitId: 'tim_a', dateKey })
  })

  it.each(['no-separator', `${habitId}_`, `_${dateKey}`, `${habitId}_2026-02-30`])(
    'returns null for %s',
    (bad) => {
      expect(parseHabitLogId(bad)).toBeNull()
    },
  )
})

describe('habitLogSchema', () => {
  it('accepts a log whose fields match its id', () => {
    expect(habitLogSchema.parse(log)).toEqual(log)
  })

  it('rejects a habitId that disagrees with the id prefix', () => {
    expect(habitLogSchema.safeParse({ ...log, habitId: 'other-habit' }).success).toBe(false)
  })

  it('rejects a dateKey that disagrees with the id suffix', () => {
    expect(habitLogSchema.safeParse({ ...log, dateKey: '2026-12-05' }).success).toBe(false)
  })

  it('rejects a log that is not completed', () => {
    expect(habitLogSchema.safeParse({ ...log, completed: false }).success).toBe(false)
  })

  it('rejects an unknown origin', () => {
    expect(habitLogSchema.safeParse({ ...log, origin: 'mobile' }).success).toBe(false)
  })

  it('requires a timestamp for checkedInAt', () => {
    expect(habitLogSchema.safeParse({ ...log, checkedInAt: 'baru saja' }).success).toBe(false)
  })
})
