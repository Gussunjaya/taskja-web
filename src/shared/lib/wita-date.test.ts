import { describe, expect, it } from 'vitest'
import {
  addDaysToKey,
  diffInDaysKeys,
  formatWitaClockLine,
  formatWitaDate,
  formatWitaLongDate,
  formatWitaShortDate,
  formatWitaTime,
  getWitaDateKey,
  getWitaDayStart,
  getWitaGreeting,
  getWitaHour,
  getWitaNowParts,
  isWitaDateKey,
  parseDateKey,
} from './wita-date'

/**
 * All expectations are written as explicit UTC instants because the whole point
 * of this module is the UTC+8 shift. A test that builds dates with local
 * `new Date(y, m, d)` would pass on the owner's machine and fail everywhere else.
 */

describe('getWitaDateKey', () => {
  it('keeps the previous WITA day until 15:59 UTC', () => {
    expect(getWitaDateKey(new Date('2026-12-03T15:59:00.000Z'))).toBe('2026-12-03')
  })

  it('rolls to the new WITA day exactly at 16:00 UTC', () => {
    expect(getWitaDateKey(new Date('2026-12-03T16:00:00.000Z'))).toBe('2026-12-04')
  })

  it('rolls the year over at 16:00 UTC on 31 December', () => {
    expect(getWitaDateKey(new Date('2026-12-31T16:00:00.000Z'))).toBe('2027-01-01')
  })

  it('formats single-digit months and days with two digits', () => {
    expect(getWitaDateKey(new Date('2027-01-04T02:00:00.000Z'))).toBe('2027-01-04')
  })
})

describe('getWitaHour', () => {
  it('reports 0 at WITA midnight', () => {
    expect(getWitaHour(new Date('2026-12-03T16:00:00.000Z'))).toBe(0)
  })

  it('reports the shifted hour, not the UTC hour', () => {
    expect(getWitaHour(new Date('2026-12-04T01:30:00.000Z'))).toBe(9)
  })

  it('never returns 24 for the last hour of the day', () => {
    expect(getWitaHour(new Date('2026-12-04T15:59:00.000Z'))).toBe(23)
  })
})

describe('getWitaGreeting', () => {
  const cases: Array<[string, string]> = [
    ['2026-12-03T15:59:00.000Z', 'Selamat malam'], // 23:59 WITA
    ['2026-12-03T16:00:00.000Z', 'Selamat malam'], // 00:00 WITA
    ['2026-12-03T19:59:00.000Z', 'Selamat malam'], // 03:59 WITA
    ['2026-12-03T20:00:00.000Z', 'Selamat pagi'], // 04:00 WITA
    ['2026-12-04T02:59:00.000Z', 'Selamat pagi'], // 10:59 WITA
    ['2026-12-04T03:00:00.000Z', 'Selamat siang'], // 11:00 WITA
    ['2026-12-04T06:59:00.000Z', 'Selamat siang'], // 14:59 WITA
    ['2026-12-04T07:00:00.000Z', 'Selamat sore'], // 15:00 WITA
    ['2026-12-04T10:59:00.000Z', 'Selamat sore'], // 18:59 WITA
    ['2026-12-04T11:00:00.000Z', 'Selamat malam'], // 19:00 WITA
  ]

  it.each(cases)('maps %s to the right greeting at its boundary', (iso, greeting) => {
    expect(getWitaGreeting(new Date(iso))).toBe(greeting)
  })
})

describe('formatters', () => {
  const midMorning = new Date('2026-12-04T01:41:00.000Z') // 09:41 WITA, a Friday

  it('writes the clock with a dot separator', () => {
    expect(formatWitaTime(midMorning)).toBe('09.41')
  })

  it('writes the long date in Indonesian', () => {
    expect(formatWitaLongDate(midMorning)).toBe('Jumat, 4 Desember 2026')
  })

  it('writes the short date in Indonesian', () => {
    expect(formatWitaShortDate(midMorning)).toBe('4 Des')
  })

  it('composes the canonical clock line', () => {
    expect(formatWitaClockLine(midMorning)).toBe('Jumat, 4 Desember 2026 · 09.41 WITA')
  })
})

describe('getWitaDayStart', () => {
  it('returns 16:00 UTC of the previous day for a WITA morning', () => {
    expect(getWitaDayStart(new Date('2026-12-04T01:41:00.000Z')).toISOString()).toBe(
      '2026-12-03T16:00:00.000Z',
    )
  })

  it('still belongs to the same WITA day one second before midnight', () => {
    expect(getWitaDayStart(new Date('2026-12-04T15:59:59.999Z')).toISOString()).toBe(
      '2026-12-03T16:00:00.000Z',
    )
  })

  it('rolls over exactly at 16:00 UTC', () => {
    expect(getWitaDayStart(new Date('2026-12-04T16:00:00.000Z')).toISOString()).toBe(
      '2026-12-04T16:00:00.000Z',
    )
  })
})

describe('parseDateKey', () => {
  it('splits a valid key into numbers', () => {
    expect(parseDateKey('2026-12-04')).toEqual({ year: 2026, month: 12, day: 4 })
  })

  it('accepts a real leap day', () => {
    expect(parseDateKey('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29 })
  })

  it.each([
    '2026-2-4',
    '2026-02-30',
    '2027-02-29',
    '1900-02-29',
    '2026-13-01',
    '2026-00-10',
    'not-a-date',
    '2026-12-04T00:00:00Z',
    '',
  ])('rejects %s with a RangeError', (bad) => {
    expect(() => parseDateKey(bad)).toThrow(RangeError)
  })
})

describe('isWitaDateKey', () => {
  it('accepts a well-formed calendar key', () => {
    expect(isWitaDateKey('2026-12-04')).toBe(true)
  })

  it('rejects an impossible calendar day', () => {
    expect(isWitaDateKey('2026-02-30')).toBe(false)
  })

  it('rejects a non-string value', () => {
    expect(isWitaDateKey(20261204)).toBe(false)
  })
})

describe('addDaysToKey', () => {
  it('returns the same key for zero days', () => {
    expect(addDaysToKey('2026-12-04', 0)).toBe('2026-12-04')
  })

  it('crosses a month boundary', () => {
    expect(addDaysToKey('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('crosses a year boundary backwards', () => {
    expect(addDaysToKey('2027-01-01', -1)).toBe('2026-12-31')
  })

  it('lands on a leap day', () => {
    expect(addDaysToKey('2028-02-28', 1)).toBe('2028-02-29')
  })

  it('skips the missing 29 February of a non-leap year', () => {
    expect(addDaysToKey('2027-02-28', 1)).toBe('2027-03-01')
  })

  it('handles a negative multi-week jump', () => {
    expect(addDaysToKey('2026-03-01', -14)).toBe('2026-02-15')
  })
})

describe('diffInDaysKeys', () => {
  it('counts forward days', () => {
    expect(diffInDaysKeys('2026-12-01', '2026-12-04')).toBe(3)
  })

  it('counts backwards days as negative', () => {
    expect(diffInDaysKeys('2026-12-04', '2026-12-01')).toBe(-3)
  })

  it('returns zero for the same key', () => {
    expect(diffInDaysKeys('2026-12-04', '2026-12-04')).toBe(0)
  })

  it('counts the leap day exactly once', () => {
    expect(diffInDaysKeys('2028-02-28', '2028-03-01')).toBe(2)
  })

  it('spans a year boundary', () => {
    expect(diffInDaysKeys('2026-12-31', '2027-01-02')).toBe(2)
  })
})

describe('getWitaNowParts', () => {
  it('splits the shifted instant into numeric parts', () => {
    expect(getWitaNowParts(new Date('2026-12-04T01:41:30.000Z'))).toEqual({
      dateKey: '2026-12-04',
      hour: 9,
      minute: 41,
      second: 30,
    })
  })

  it('reports midnight as hour 0, not 24', () => {
    const parts = getWitaNowParts(new Date('2026-12-03T16:00:00.000Z'))
    expect(parts).toEqual({ dateKey: '2026-12-04', hour: 0, minute: 0, second: 0 })
  })
})

describe('formatWitaDate', () => {
  const todayKey = '2026-12-04'

  it('names today', () => {
    expect(formatWitaDate(todayKey, todayKey)).toBe('Hari ini')
  })

  it('names yesterday', () => {
    expect(formatWitaDate('2026-12-03', todayKey)).toBe('Kemarin')
  })

  it('names tomorrow', () => {
    expect(formatWitaDate('2026-12-05', todayKey)).toBe('Besok')
  })

  it('falls back to a short absolute date', () => {
    expect(formatWitaDate('2026-12-11', todayKey)).toBe('11 Des 2026')
  })

  it('keeps the year when the day is in another year', () => {
    expect(formatWitaDate('2025-12-31', todayKey)).toBe('31 Des 2025')
  })
})
