import { z } from 'zod'
import { dateKeySchema, isoTimestampSchema, syncOriginSchema } from '@/shared/lib/schema-primitives'

export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const
export type TaskPriority = (typeof TASK_PRIORITIES)[number]

const titleSchema = z
  .string()
  .trim()
  .min(1, 'Judul tidak boleh kosong')
  .max(160, 'Judul maksimal 160 karakter')

const orderSchema = z.number().refine(Number.isFinite, 'Urutan harus angka terbatas')

/** Free-text label so the owner can invent categories; empty means "tanpa kategori". */
const categorySchema = z
  .string()
  .trim()
  .max(40, 'Kategori maksimal 40 karakter')
  .nullable()
  .optional()

/** What the UI collects. Server-owned fields are added by the repository. */
export const taskDraftSchema = z.object({
  title: titleSchema,
  notes: z.string().max(1000, 'Catatan maksimal 1000 karakter').optional(),
  priority: z.enum(TASK_PRIORITIES),
  dueDate: dateKeySchema.nullable(),
  category: categorySchema,
  order: orderSchema,
})

/** A task exactly as it is stored and as the UI reads it back. */
export const taskSchema = taskDraftSchema.extend({
  id: z.string().min(1),
  completed: z.boolean(),
  completedAt: isoTimestampSchema.nullable(),
  origin: syncOriginSchema,
  createdAt: isoTimestampSchema,
  updatedAt: isoTimestampSchema,
})

export type TaskDraft = z.infer<typeof taskDraftSchema>
export type Task = z.infer<typeof taskSchema>
export type TaskPatch = Partial<TaskDraft> & { completed?: boolean }
