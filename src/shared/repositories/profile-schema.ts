import { z } from 'zod'
import { isoTimestampSchema } from '@/shared/lib/schema-primitives'

export const PROFILE_THEMES = ['light', 'dark', 'system'] as const
export type ProfileTheme = (typeof PROFILE_THEMES)[number]

export const profileSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  email: z.email(),
  photoURL: z
    .url()
    .refine((value) => value.startsWith('https://'), 'photoURL harus https')
    .nullable(),
  theme: z.enum(PROFILE_THEMES),
  timezone: z.literal('Asia/Makassar'),
  createdAt: isoTimestampSchema,
  updatedAt: isoTimestampSchema,
})

export type Profile = z.infer<typeof profileSchema>
