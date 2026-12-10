import { describe, expect, it } from 'vitest'
import {
  normalizeTaskDueDate,
  normalizeTaskOrder,
  normalizeTaskOrigin,
  normalizeTaskPriority,
} from './task-parse'

describe('normalizeTaskPriority', () => {
  it('lowercases bot priorities', () => {
    expect(normalizeTaskPriority('MEDIUM')).toBe('medium')
    expect(normalizeTaskPriority('HIGH')).toBe('high')
    expect(normalizeTaskPriority('low')).toBe('low')
  })

  it('defaults unknown or missing values to medium', () => {
    expect(normalizeTaskPriority('URGENT')).toBe('medium')
    expect(normalizeTaskPriority(undefined)).toBe('medium')
    expect(normalizeTaskPriority(42)).toBe('medium')
  })
})

describe('normalizeTaskOrigin', () => {
  it('keeps web, maps everything else to discord', () => {
    expect(normalizeTaskOrigin('web')).toBe('web')
    expect(normalizeTaskOrigin('discord')).toBe('discord')
    expect(normalizeTaskOrigin('system')).toBe('discord')
    expect(normalizeTaskOrigin(undefined)).toBe('discord')
  })
})

describe('normalizeTaskOrder', () => {
  it('keeps a finite web order', () => {
    expect(normalizeTaskOrder(3, '2026-12-10T05:55:19.883Z')).toBe(3)
    expect(normalizeTaskOrder(0, '2026-12-10T05:55:19.883Z')).toBe(0)
  })

  it('derives order from createdAt when the bot omits it', () => {
    expect(normalizeTaskOrder(undefined, '2026-12-10T05:55:19.883Z')).toBe(
      Date.parse('2026-12-10T05:55:19.883Z'),
    )
    expect(normalizeTaskOrder(Number.NaN, 'bukan-tanggal')).toBe(0)
  })
})

describe('normalizeTaskDueDate', () => {
  it('keeps an explicit web date key', () => {
    expect(normalizeTaskDueDate({ dueDate: '2026-12-06' })).toBe('2026-12-06')
  })

  it('derives the WITA date key from the bot dueTimestamp', () => {
    // 2026-12-10T15:59:00Z is 2026-12-10 in WITA (UTC+8, same calendar day).
    expect(normalizeTaskDueDate({ dueTimestamp: '2026-12-10T15:59:00.000Z' })).toBe('2026-12-10')
    // 17:30Z crosses midnight in WITA.
    expect(normalizeTaskDueDate({ dueTimestamp: '2026-12-10T17:30:00.000Z' })).toBe(
      '2026-12-11',
    )
  })

  it('converts a full-ISO dueDate and rejects garbage', () => {
    expect(normalizeTaskDueDate({ dueDate: '2026-12-10T15:59:00.000Z' })).toBe('2026-12-10')
    expect(normalizeTaskDueDate({ dueDate: 'bukan-tanggal' })).toBeNull()
    expect(normalizeTaskDueDate({})).toBeNull()
  })
})
