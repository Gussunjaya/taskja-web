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
