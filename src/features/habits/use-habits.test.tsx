import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { createLocalStorageRepositories } from '@/shared/repositories/local-storage-repo'
import type { HabitDraft } from './habit-schema'
import { useHabitLogs, useHabits } from './use-habits'

const draft: HabitDraft = { name: 'Minum air 2 liter', icon: 'droplet', color: 'sky', archived: false }

const TODAY = '2026-12-04'
const YESTERDAY = '2026-12-03'

function createRepo(overrides: Parameters<typeof createLocalStorageRepositories>[0] = {}) {
  return createLocalStorageRepositories({
    latencyMs: 0,
    seed: false,
    now: () => new Date('2026-12-04T09:00:00.000Z'),
    ...overrides,
  })
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('useHabits', () => {
  it('follows habit creation and edits', async () => {
    const repo = createRepo()
    const { result } = renderHook(() => useHabits(repo))

    expect(result.current.habits).toEqual([])

    await act(async () => {
      await result.current.createHabit(draft)
    })
    expect(result.current.habits.map((habit) => habit.name)).toEqual(['Minum air 2 liter'])

    const habit = result.current.habits[0]
    await act(async () => {
      await result.current.updateHabit(habit.id, { name: 'Minum air 2,5 liter' })
    })
    expect(result.current.habits[0]?.name).toBe('Minum air 2,5 liter')
  })

  it('checks in and undoes, updating both the streak and the log list', async () => {
    const repo = createRepo()
    const habit = await repo.habits.createHabit(draft)

    const habits = renderHook(() => useHabits(repo))
    const logs = renderHook(() => useHabitLogs(repo))

    await act(async () => {
      await habits.result.current.checkIn(habit.id, TODAY)
    })

    expect(habits.result.current.habits[0]?.currentStreak).toBe(1)
    expect(habits.result.current.habits[0]?.lastCompletedDate).toBe(TODAY)
    expect(logs.result.current).toHaveLength(1)

    await act(async () => {
      await habits.result.current.undoCheckIn(habit.id, TODAY)
    })

    expect(habits.result.current.habits[0]?.currentStreak).toBe(0)
    expect(habits.result.current.habits[0]?.lastCompletedDate).toBeNull()
    expect(logs.result.current).toEqual([])
  })

  it('keeps a yesterday run alive and counts today on top of it', async () => {
    const repo = createRepo()
    const habit = await repo.habits.createHabit(draft)
    await repo.habitLogs.checkIn(habit.id, YESTERDAY)

    const { result } = renderHook(() => useHabits(repo))

    await act(async () => {
      await result.current.checkIn(habit.id, TODAY)
    })

    expect(result.current.habits[0]?.currentStreak).toBe(2)
  })

  it('rolls back a failed check-in on both collections', async () => {
    const repo = createRepo({ failWrites: (operation) => operation === 'habit.checkIn' })
    const habit = await repo.habits.createHabit(draft)

    const habits = renderHook(() => useHabits(repo))
    const logs = renderHook(() => useHabitLogs(repo))

    await act(async () => {
      await expect(habits.result.current.checkIn(habit.id, TODAY)).rejects.toThrow(/gagal/i)
    })

    expect(habits.result.current.habits[0]?.currentStreak).toBe(0)
    expect(logs.result.current).toEqual([])
  })

  it('rejects a check-in on an archived habit without touching state', async () => {
    const repo = createRepo()
    const habit = await repo.habits.createHabit(draft)
    await repo.habits.updateHabit(habit.id, { archived: true })

    const { result } = renderHook(() => useHabits(repo))

    await act(async () => {
      await expect(result.current.checkIn(habit.id, TODAY)).rejects.toThrow(/arsip/i)
    })

    expect(result.current.habits[0]?.currentStreak).toBe(0)
  })
})
