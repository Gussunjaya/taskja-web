/**
 * Single source of truth for the owner's timezone.
 *
 * taskja-bot resets habit days at 00:00 Asia/Makassar, so the web app must derive
 * every "today" from this zone as well. WITA is UTC+8 with no DST, which is why
 * date keys (YYYY-MM-DD) are used as the unit of comparison instead of millisecond
 * arithmetic — see Phase 2 for the day-math helpers built on top of this.
 */
export const WITA_TIME_ZONE = 'Asia/Makassar'

const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: WITA_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const hourFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: WITA_TIME_ZONE,
  hour: '2-digit',
  hour12: false,
})

const longDateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: WITA_TIME_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: WITA_TIME_ZONE,
  day: 'numeric',
  month: 'short',
})

const timeFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: WITA_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const absoluteDateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: WITA_TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const clockPartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: WITA_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const MS_PER_DAY = 86_400_000

/** `YYYY-MM-DD` for the given instant, evaluated in WITA. */
export function getWitaDateKey(date: Date = new Date()): string {
  return dateKeyFormatter.format(date)
}

/** 0–23 hour of the given instant in WITA. */
export function getWitaHour(date: Date = new Date()): number {
  const hour = hourFormatter.formatToParts(date).find((part) => part.type === 'hour')?.value
  const parsed = Number(hour ?? '0')
  return Number.isFinite(parsed) ? parsed % 24 : 0
}

/** `Kamis, 4 Desember 2026` */
export function formatWitaLongDate(date: Date = new Date()): string {
  return longDateFormatter.format(date)
}

/** `4 Des` */
export function formatWitaShortDate(date: Date = new Date()): string {
  return shortDateFormatter.format(date)
}

/** `09.41` */
export function formatWitaTime(date: Date = new Date()): string {
  return timeFormatter.format(date).replace(':', '.')
}

export function getWitaGreeting(date: Date = new Date()): string {
  const hour = getWitaHour(date)
  if (hour < 4) return 'Selamat malam'
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 19) return 'Selamat sore'
  return 'Selamat malam'
}

/** `Kamis, 4 Desember 2026 · 09.41 WITA` — the canonical clock line. */
export function formatWitaClockLine(date: Date = new Date()): string {
  return `${formatWitaLongDate(date)} · ${formatWitaTime(date)} WITA`
}

/**
 * Start of the WITA calendar day that contains `date`, expressed as a UTC instant.
 * 00:00 WITA is 16:00 UTC of the previous day, so this is the boundary the bot
 * and the web app must agree on.
 */
export function getWitaDayStart(date: Date = new Date()): Date {
  return new Date(`${getWitaDateKey(date)}T00:00:00+08:00`)
}

/** Split a `YYYY-MM-DD` key into numbers, rejecting impossible calendar days. */
export function parseDateKey(key: string): { year: number; month: number; day: number } {
  const match = DATE_KEY_PATTERN.exec(key)
  if (!match) throw new RangeError(`Invalid WITA date key: ${key}`)

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])

  // Date.UTC maps years 0–99 to 1900+, so build the probe from a fixed year first.
  const probe = new Date(0)
  probe.setUTCFullYear(year, month - 1, day)
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    throw new RangeError(`Invalid WITA date key: ${key}`)
  }

  return { year, month, day }
}

/** Non-throwing guard for untrusted keys (storage, Firestore payloads, URL params). */
export function isWitaDateKey(value: unknown): value is string {
  if (typeof value !== 'string') return false

  try {
    parseDateKey(value)
    return true
  } catch {
    return false
  }
}

function keyFromUtcDate(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, '0')
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function utcInstantFromKey(key: string): number {
  const { year, month, day } = parseDateKey(key)
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  return date.getTime()
}

/** Shift a date key by whole days; negative values move into the past. */
export function addDaysToKey(key: string, days: number): string {
  if (!Number.isInteger(days)) throw new RangeError(`Day offset must be an integer: ${days}`)
  return keyFromUtcDate(new Date(utcInstantFromKey(key) + days * MS_PER_DAY))
}

/** Whole days from `fromKey` to `toKey` (positive when `toKey` is later). */
export function diffInDaysKeys(fromKey: string, toKey: string): number {
  return Math.round((utcInstantFromKey(toKey) - utcInstantFromKey(fromKey)) / MS_PER_DAY)
}

/** WITA wall-clock parts for the given instant, ready for timers and greeting logic. */
export function getWitaNowParts(date: Date = new Date()): {
  dateKey: string
  hour: number
  minute: number
  second: number
} {
  const parts = clockPartsFormatter.formatToParts(date)
  const read = (type: 'hour' | 'minute' | 'second'): number => {
    const value = Number(parts.find((part) => part.type === type)?.value ?? '0')
    return Number.isFinite(value) ? value : 0
  }

  return {
    dateKey: getWitaDateKey(date),
    hour: read('hour') % 24,
    minute: read('minute'),
    second: read('second'),
  }
}

/**
 * Human label for a date key: `Hari ini` / `Kemarin` / `Besok`, otherwise
 * `11 Des 2026`. `todayKey` is injectable so the caller can freeze "today".
 */
export function formatWitaDate(key: string, todayKey: string = getWitaDateKey()): string {
  parseDateKey(key)
  const offset = diffInDaysKeys(todayKey, key)

  if (offset === 0) return 'Hari ini'
  if (offset === -1) return 'Kemarin'
  if (offset === 1) return 'Besok'

  // Noon avoids any chance of a neighbouring day when the formatter re-applies the zone.
  return absoluteDateFormatter.format(new Date(`${key}T12:00:00+08:00`))
}
