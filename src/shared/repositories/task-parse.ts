import type { TaskPriority } from '@/features/tasks/task-schema'
import { getWitaDateKey, isWitaDateKey } from '@/shared/lib/wita-date'

const PRIORITIES: readonly TaskPriority[] = ['low', 'medium', 'high']

/**
 * Boundary normalizers for task docs written by taskja-bot.
 *
 * The bot stores its own local shape in Firestore (`priority: "MEDIUM"`,
 * `dueTimestamp` as a full ISO datetime, no `order`, sometimes
 * `origin: "system"` on the first-seed restore). The web schema is stricter,
 * so `parseTasks` normalizes these fields here instead of letting
 * `safeParse` silently drop the whole document.
 */
export function normalizeTaskPriority(value: unknown): TaskPriority {
  if (typeof value !== 'string') return 'medium'
  const lowered = value.toLowerCase()
  return (PRIORITIES as readonly string[]).includes(lowered)
    ? (lowered as TaskPriority)
    : 'medium'
}

export function normalizeTaskOrigin(value: unknown): 'web' | 'discord' {
  return value === 'web' ? 'web' : 'discord'
}

/** Bot docs carry no `order`; creation time is a stable chronological proxy. */
export function normalizeTaskOrder(value: unknown, createdAtIso: string): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const parsed = Date.parse(createdAtIso)
  return Number.isFinite(parsed) ? parsed : 0
}

function dateKeyFromTimestamp(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const instant = new Date(value)
  return Number.isNaN(instant.getTime()) ? null : getWitaDateKey(instant)
}

/** Prefer an explicit `dueDate` date key; fall back to the bot's `dueTimestamp`. */
export function normalizeTaskDueDate(data: {
  dueDate?: unknown
  dueTimestamp?: unknown
}): string | null {
  if (isWitaDateKey(data.dueDate)) return data.dueDate
  return dateKeyFromTimestamp(data.dueDate) ?? dateKeyFromTimestamp(data.dueTimestamp)
}
