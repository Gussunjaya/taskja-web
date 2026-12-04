import { z } from 'zod'
import { isWitaDateKey } from './wita-date'

/**
 * Shared schema primitives. The repository, the forms and (in Phase 4) the
 * Firestore adapter all validate against these exact rules, so a payload cannot
 * be legal in one layer and illegal in another.
 */

export const syncOriginSchema = z.enum(['web', 'discord'])

export const dateKeySchema = z
  .string()
  .refine(isWitaDateKey, 'Expected a real YYYY-MM-DD WITA date key')

export const nullableDateKeySchema = dateKeySchema.nullable()

// Our own writes always use `new Date().toISOString()`. Firestore Timestamps are
// converted to this shape at the repository boundary (see D10 in ROADMAP).
const ISO_TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/

export const isoTimestampSchema = z
  .string()
  .regex(ISO_TIMESTAMP_PATTERN, 'Expected an ISO 8601 UTC timestamp with milliseconds')
