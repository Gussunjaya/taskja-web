import { z } from 'zod'
import { dateKeySchema, isoTimestampSchema, syncOriginSchema } from '@/shared/lib/schema-primitives'

/** Curated keys only — the UI maps each one to a concrete lucide icon. */
export const HABIT_ICONS = [
  'droplet',
  'book-open',
  'footprints',
  'moon',
  'dumbbell',
  'leaf',
  'sun',
  'coffee',
] as const

/** Curated palette keys; the UI resolves them to design tokens, never raw hex. */
export const HABIT_COLORS = ['indigo', 'emerald', 'amber', 'rose', 'sky', 'violet'] as const

const nameSchema = z
  .string()
  .trim()
  .min(1, 'Nama kebiasaan tidak boleh kosong')
  .max(80, 'Nama kebiasaan maksimal 80 karakter')

const streakCountSchema = z.number().int().min(0)

export const habitDraftSchema = z.object({
  name: nameSchema,
  icon: z.enum(HABIT_ICONS),
  color: z.enum(HABIT_COLORS),
  archived: z.boolean().default(false),
})

export const habitSchema = habitDraftSchema
  .extend({
    id: z.string().min(1),
    currentStreak: streakCountSchema,
    longestStreak: streakCountSchema,
    lastCompletedDate: dateKeySchema.nullable(),
    origin: syncOriginSchema,
    createdAt: isoTimestampSchema,
    updatedAt: isoTimestampSchema,
  })
  .refine((habit) => habit.longestStreak >= habit.currentStreak, {
    message: 'Rekor terpanjang tidak boleh lebih pendek dari streak saat ini',
    path: ['longestStreak'],
  })

export type HabitIcon = (typeof HABIT_ICONS)[number]
export type HabitColor = (typeof HABIT_COLORS)[number]
export type HabitDraft = z.input<typeof habitDraftSchema>
export type Habit = z.infer<typeof habitSchema>
export type HabitPatch = Partial<Pick<HabitDraft, 'name' | 'icon' | 'color' | 'archived'>>
