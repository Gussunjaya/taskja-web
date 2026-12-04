import { habitLogId } from '@/features/habits/habit-log-schema'
import type { Habit } from '@/features/habits/habit-schema'
import type { HabitLog } from '@/features/habits/habit-log-schema'
import type { Task } from '@/features/tasks/task-schema'
import { addDaysToKey, diffInDaysKeys, getWitaDateKey } from '@/shared/lib/wita-date'
import type { Profile } from './profile-schema'

/**
 * Realistic first-run data. Two rules keep it honest:
 *
 * 1. No placeholders — every row is something the owner would actually track.
 * 2. Seeded streaks must equal `recomputeFromLogs()` over the seeded logs, or the
 *    very first check-in would "fix" a number the user just looked at.
 */

export type MockSeed = {
  tasks: Task[]
  habits: Habit[]
  habitLogs: HabitLog[]
}

/** WITA is UTC+8 all year; no DST to worry about. */
function instantAt(dateKey: string, time = '09:00'): string {
  return new Date(`${dateKey}T${time}:00+08:00`).toISOString()
}

function dateRange(startKey: string, endKey: string): string[] {
  const keys: string[] = []
  for (let key = startKey; diffInDaysKeys(key, endKey) >= 0; key = addDaysToKey(key, 1)) {
    keys.push(key)
  }
  return keys
}

function buildLog(habitId: string, dateKey: string): HabitLog {
  return {
    id: habitLogId(habitId, dateKey),
    habitId,
    dateKey,
    completed: true,
    origin: 'web',
    checkedInAt: instantAt(dateKey, '07:30'),
  }
}

const HABIT_IDS = {
  water: '3f7c1d2e-9a4b-4c5d-8e1f-2a3b4c5d6e7f',
  reading: '5b8d2f31-6c4e-4a7b-9f2d-1c3e5a7b9d1f',
  walking: '7a1e3c5d-2b4f-4d8a-9c6e-3f5a7c9e1b3d',
  meditation: '9c3a5e7f-4d6b-4f1c-8a9e-5b7d1f3a5c7e',
  coffee: '1d5b7f9a-6e8c-4a3d-8f5b-7c9e1a3d5f7b',
} as const

export function createMockSeed(todayKey: string = getWitaDateKey()): MockSeed {
  const day = (offset: number): string => addDaysToKey(todayKey, offset)

  const waterRun = [...dateRange(day(-30), day(-19)), ...dateRange(day(-8), todayKey)]
  const readingRun = dateRange(day(-4), day(-1))
  const walkingRun = [...dateRange(day(-24), day(-20)), ...dateRange(day(-2), todayKey)]
  const coffeeRun = [...dateRange(day(-40), day(-31)), ...dateRange(day(-1), todayKey)]

  const habits: Habit[] = [
    {
      id: HABIT_IDS.water,
      name: 'Minum air 2 liter',
      icon: 'droplet',
      color: 'sky',
      archived: false,
      currentStreak: 9,
      longestStreak: 12,
      lastCompletedDate: todayKey,
      origin: 'web',
      createdAt: instantAt(day(-60), '06:30'),
      updatedAt: instantAt(todayKey, '07:30'),
    },
    {
      id: HABIT_IDS.reading,
      name: 'Membaca 20 menit',
      icon: 'book-open',
      color: 'indigo',
      archived: false,
      currentStreak: 4,
      longestStreak: 4,
      lastCompletedDate: day(-1),
      origin: 'web',
      createdAt: instantAt(day(-30), '20:15'),
      updatedAt: instantAt(day(-1), '21:05'),
    },
    {
      id: HABIT_IDS.walking,
      name: 'Jalan pagi 30 menit',
      icon: 'footprints',
      color: 'emerald',
      archived: false,
      currentStreak: 3,
      longestStreak: 5,
      lastCompletedDate: todayKey,
      origin: 'discord',
      createdAt: instantAt(day(-45), '05:45'),
      updatedAt: instantAt(todayKey, '06:10'),
    },
    {
      id: HABIT_IDS.meditation,
      name: 'Meditasi 5 menit',
      icon: 'moon',
      color: 'violet',
      archived: false,
      currentStreak: 0,
      longestStreak: 0,
      lastCompletedDate: null,
      origin: 'web',
      createdAt: instantAt(day(-2), '22:00'),
      updatedAt: instantAt(day(-2), '22:00'),
    },
    {
      id: HABIT_IDS.coffee,
      name: 'Ngopi tanpa gula',
      icon: 'coffee',
      color: 'amber',
      archived: false,
      currentStreak: 2,
      longestStreak: 10,
      lastCompletedDate: todayKey,
      origin: 'web',
      createdAt: instantAt(day(-70), '07:00'),
      updatedAt: instantAt(todayKey, '07:20'),
    },
  ]

  const habitLogs: HabitLog[] = [
    ...waterRun.map((key) => buildLog(HABIT_IDS.water, key)),
    ...readingRun.map((key) => buildLog(HABIT_IDS.reading, key)),
    ...walkingRun.map((key) => buildLog(HABIT_IDS.walking, key)),
    ...coffeeRun.map((key) => buildLog(HABIT_IDS.coffee, key)),
  ]

  const createdKey = day(-12)

  const tasks: Task[] = [
    {
      id: '2b6d8f0a-1c3e-4a5b-8d7f-9e1a2b3c4d5e',
      title: 'Rapikan backlog taskja-bot',
      notes: 'Fokus ke isu yang bikin heartbeat bolong semalam.',
      priority: 'high',
      dueDate: todayKey,
      order: 0,
      category: 'Projek',
      completed: false,
      completedAt: null,
      origin: 'discord',
      createdAt: instantAt(createdKey, '08:10'),
      updatedAt: instantAt(day(-1), '21:40'),
    },
    {
      id: '4c8e0a2b-3d5f-4b7c-9e1a-1b3c5d7e9f1a',
      title: 'Review PR normalisasi habit log',
      priority: 'medium',
      dueDate: day(1),
      order: 1,
      category: 'Projek',
      completed: false,
      completedAt: null,
      origin: 'web',
      createdAt: instantAt(createdKey, '08:20'),
      updatedAt: instantAt(day(-1), '09:05'),
    },
    {
      id: '6e0a2c4d-5f7b-4d9e-8a1c-3d5f7b9a1c3e',
      title: 'Tulis catatan rilis 0.2',
      priority: 'low',
      dueDate: day(3),
      order: 2,
      category: 'Projek',
      completed: false,
      completedAt: null,
      origin: 'web',
      createdAt: instantAt(createdKey, '08:25'),
      updatedAt: instantAt(day(-2), '16:30'),
    },
    {
      id: '8a2c4e6f-7b9d-4f1a-8c3e-5f7b9a1c3d5f',
      title: 'Cek kuota Firestore Spark',
      notes: 'Baca grafik pemakaian harian sebelum migrasi data asli.',
      priority: 'high',
      dueDate: day(-2),
      order: 3,
      category: 'Projek',
      completed: false,
      completedAt: null,
      origin: 'web',
      createdAt: instantAt(createdKey, '08:30'),
      updatedAt: instantAt(day(-4), '11:15'),
    },
    {
      id: '0b3d5f7a-9c1e-4b3d-8e5f-7a9c1e3d5f7a',
      title: 'Backup seed mock ke JSON',
      priority: 'low',
      dueDate: null,
      order: 4,
      category: 'Admin',
      completed: true,
      completedAt: instantAt(day(-1), '14:20'),
      origin: 'web',
      createdAt: instantAt(day(-9), '10:00'),
      updatedAt: instantAt(day(-1), '14:20'),
    },
    {
      id: '2d5f7a9c-1e3b-4d5f-8a7c-9e1b3d5f7a9c',
      title: 'Rapikan token warna dark mode',
      priority: 'medium',
      dueDate: day(1),
      order: 5,
      category: null,
      completed: false,
      completedAt: null,
      origin: 'web',
      createdAt: instantAt(day(-7), '13:40'),
      updatedAt: instantAt(day(-3), '13:40'),
    },
    {
      id: '4f7a9c1e-3d5b-4f7a-8c9e-1b3d5f7a9c1e',
      title: 'Uji navigasi keyboard di halaman tugas',
      priority: 'high',
      dueDate: todayKey,
      order: 6,
      category: 'Tugas Sekolah',
      completed: false,
      completedAt: null,
      origin: 'web',
      createdAt: instantAt(day(-5), '09:50'),
      updatedAt: instantAt(day(-5), '09:50'),
    },
    {
      id: '6a9c1e3f-5b7d-4a9c-8e1b-3d5f7a9c1e3f',
      title: 'Baca dokumen Firestore security rules',
      priority: 'medium',
      dueDate: null,
      order: 7,
      category: 'Tugas Sekolah',
      completed: true,
      completedAt: instantAt(day(-3), '20:05'),
      origin: 'discord',
      createdAt: instantAt(day(-11), '07:35'),
      updatedAt: instantAt(day(-3), '20:05'),
    },
    {
      id: '8c1e3f5a-7d9b-4c1e-8a3d-5f7a9c1e3f5a',
      title: 'Hapus dependency yang tidak dipakai',
      priority: 'low',
      dueDate: day(7),
      order: 8,
      category: 'Admin',
      completed: false,
      completedAt: null,
      origin: 'web',
      createdAt: instantAt(day(-2), '15:10'),
      updatedAt: instantAt(day(-2), '15:10'),
    },
    {
      id: '0e3f5a7c-9b1d-4e3f-8c5a-7d9b1c3e5f7a',
      title: 'Catat ide habit baru untuk minggu depan',
      notes: 'Kandidat: jalan kaki 10 ribu langkah, tidur sebelum 23.00.',
      priority: 'low',
      dueDate: null,
      order: 9,
      category: 'Rumah',
      completed: false,
      completedAt: null,
      origin: 'web',
      createdAt: instantAt(day(-1), '19:25'),
      updatedAt: instantAt(day(-1), '19:25'),
    },
  ]

  return { tasks, habits, habitLogs }
}

export function createMockProfile(todayKey: string = getWitaDateKey()): Profile {
  return {
    displayName: 'Gussunjaya',
    email: 'gussunn14@gmail.com',
    photoURL: null,
    theme: 'system',
    timezone: 'Asia/Makassar',
    createdAt: instantAt(addDaysToKey(todayKey, -90), '08:00'),
    updatedAt: instantAt(todayKey, '08:00'),
  }
}

/** Profile for an unseeded workspace: the app needs an owner row to edit. */
export function createBlankProfile(now: Date = new Date()): Profile {
  const timestamp = now.toISOString()
  return {
    displayName: 'Pemilik Taskja',
    email: 'owner@taskja.local',
    photoURL: null,
    theme: 'system',
    timezone: 'Asia/Makassar',
    createdAt: timestamp,
    updatedAt: timestamp,
  }
}
