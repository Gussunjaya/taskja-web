import {
  BookOpen,
  Coffee,
  Droplet,
  Dumbbell,
  Footprints,
  Leaf,
  Moon,
  Sun,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { HabitColor, HabitIcon } from './habit-schema'

/**
 * The single place a habit key becomes something visible. Both maps are total
 * over the curated unions in `habit-schema.ts`, so a new key that is missing
 * here fails the type check instead of rendering an empty swatch.
 */
export const HABIT_ICON_COMPONENTS: Record<HabitIcon, LucideIcon> = {
  droplet: Droplet,
  'book-open': BookOpen,
  footprints: Footprints,
  moon: Moon,
  dumbbell: Dumbbell,
  leaf: Leaf,
  sun: Sun,
  coffee: Coffee,
}

export const HABIT_ICON_LABELS: Record<HabitIcon, string> = {
  droplet: 'Air',
  'book-open': 'Buku',
  footprints: 'Jalan',
  moon: 'Bulan',
  dumbbell: 'Olahraga',
  leaf: 'Daun',
  sun: 'Matahari',
  coffee: 'Kopi',
}

/**
 * Only text and soft-surface tokens: solid fills are painted with `bg-current`
 * / `border-current`, so one accent class colors an icon, a dot, and a sparkle.
 */
export type HabitColorTokens = {
  text: string
  soft: string
}

export const HABIT_COLOR_TOKENS: Record<HabitColor, HabitColorTokens> = {
  indigo: { text: 'text-primary', soft: 'bg-primary-soft' },
  emerald: { text: 'text-success', soft: 'bg-success-soft' },
  amber: { text: 'text-warning', soft: 'bg-warning-soft' },
  rose: { text: 'text-destructive', soft: 'bg-destructive-soft' },
  sky: { text: 'text-habit-sky', soft: 'bg-habit-sky-soft' },
  violet: { text: 'text-habit-violet', soft: 'bg-habit-violet-soft' },
}

export const HABIT_COLOR_LABELS: Record<HabitColor, string> = {
  indigo: 'Indigo',
  emerald: 'Emerald',
  amber: 'Amber',
  rose: 'Rose',
  sky: 'Langit',
  violet: 'Violet',
}
