import { z } from 'zod'
import { isoTimestampSchema, syncOriginSchema } from '@/shared/lib/schema-primitives'
import { isWitaDateKey, parseDateKey } from '@/shared/lib/wita-date'

/**
 * Habit logs use a deterministic document id so a simultaneous web + Discord
 * check-in cannot create two rows. Never generate a random log id.
 */
export function habitLogId(habitId: string, dateKey: string): string {
  parseDateKey(dateKey)
  if (habitId.length === 0) throw new RangeError('habitId is required for a habit log id')
  return `${habitId}_${dateKey}`
}

export function parseHabitLogId(id: string): { habitId: string; dateKey: string } | null {
  const separator = id.lastIndexOf('_')
  if (separator <= 0 || separator === id.length - 1) return null

  const habitId = id.slice(0, separator)
  const dateKey = id.slice(separator + 1)
  if (!isWitaDateKey(dateKey)) return null

  return { habitId, dateKey }
}

export const habitLogSchema = z
  .object({
    id: z.string().min(1),
    habitId: z.string().min(1),
    dateKey: z.string(),
    completed: z.literal(true),
    origin: syncOriginSchema,
    checkedInAt: isoTimestampSchema,
  })
  .refine((log) => isWitaDateKey(log.dateKey), {
    message: 'dateKey must be a real WITA day',
    path: ['dateKey'],
  })
  .refine((log) => log.id === `${log.habitId}_${log.dateKey}`, {
    message: 'Document id must be habitId_dateKey',
    path: ['id'],
  })

export type HabitLog = z.infer<typeof habitLogSchema>
