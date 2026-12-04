import { describe, expect, it } from 'vitest'
import {
  formatWitaClockLine,
  formatWitaLongDate,
  formatWitaShortDate,
  formatWitaTime,
  getWitaDateKey,
  getWitaGreeting,
  getWitaHour,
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
