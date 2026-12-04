import { beforeEach, describe, expect, it } from 'vitest'
import { createLocalStorageRepositories, TASKJA_STORAGE_KEY } from './local-storage-repo'
import type { TaskDraft } from '@/features/tasks/task-schema'

const draft: TaskDraft = {
  title: 'Rapikan backlog',
  priority: 'medium',
  dueDate: null,
  order: 0,
}

const habitDraft = { name: 'Minum air 2 liter', icon: 'droplet' as const, color: 'emerald' as const }

function stored(key = TASKJA_STORAGE_KEY): unknown {
  const raw = window.localStorage.getItem(key)
  return raw === null ? null : JSON.parse(raw)
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('seeding', () => {
  it('seeds a realistic dataset on first run and persists it', () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0 })

    expect(repo.tasks.getSnapshot().length).toBeGreaterThanOrEqual(8)
    expect(repo.habits.getSnapshot().length).toBeGreaterThanOrEqual(4)
    expect(repo.habitLogs.getSnapshot().length).toBeGreaterThan(20)
    expect(repo.profile.getSnapshot()?.timezone).toBe('Asia/Makassar')
    expect(stored()).toMatchObject({ version: 1 })
  })

  it('reseeds when the stored payload has an unknown version', () => {
    window.localStorage.setItem(
      TASKJA_STORAGE_KEY,
      JSON.stringify({ version: 999, tasks: [], habits: [], habitLogs: [], profile: null }),
    )

    const repo = createLocalStorageRepositories({ latencyMs: 0 })
    expect(repo.tasks.getSnapshot().length).toBeGreaterThan(0)
  })

  it('reseeds instead of crashing on corrupt JSON', () => {
    window.localStorage.setItem(TASKJA_STORAGE_KEY, '{not json')

    expect(() => createLocalStorageRepositories({ latencyMs: 0 })).not.toThrow()
  })

  it('keeps existing data across instances', async () => {
    const first = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    await first.tasks.createTask(draft)

    const second = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    expect(second.tasks.getSnapshot().map((task) => task.title)).toEqual(['Rapikan backlog'])
  })

  it('starts empty when seeding is disabled', () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    expect(repo.tasks.getSnapshot()).toEqual([])
    expect(repo.habits.getSnapshot()).toEqual([])
  })

  it('keeps the seeded streaks consistent with the log history', async () => {
    const { recomputeFromLogs } = await import('@/features/habits/streak-engine')
    const repo = createLocalStorageRepositories({ latencyMs: 0 })

    for (const habit of repo.habits.getSnapshot()) {
      const keys = repo.habitLogs
        .getSnapshot()
        .filter((log) => log.habitId === habit.id)
        .map((log) => log.dateKey)
      const rebuilt = recomputeFromLogs(keys, habit.lastCompletedDate ?? '2026-12-04')
      expect(rebuilt.currentStreak).toBe(habit.currentStreak)
      expect(rebuilt.longestStreak).toBe(habit.longestStreak)
    }
  })
})

describe('task writes', () => {
  it('creates a task with a UUID, web origin and timestamps', async () => {
    const now = () => new Date('2026-12-04T01:41:00.000Z')
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false, now })

    const task = await repo.tasks.createTask(draft)

    expect(task.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(task).toMatchObject({
      ...draft,
      completed: false,
      completedAt: null,
      origin: 'web',
      createdAt: '2026-12-04T01:41:00.000Z',
      updatedAt: '2026-12-04T01:41:00.000Z',
    })
    expect(repo.tasks.getSnapshot()).toHaveLength(1)
  })

  it('rejects an invalid draft without touching the snapshot', async () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })

    await expect(repo.tasks.createTask({ ...draft, title: '   ' })).rejects.toThrow()
    expect(repo.tasks.getSnapshot()).toEqual([])
  })

  it('merges an update and bumps updatedAt', async () => {
    let clock = new Date('2026-12-04T01:41:00.000Z')
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false, now: () => clock })
    const task = await repo.tasks.createTask(draft)

    clock = new Date('2026-12-04T02:00:00.000Z')
    const updated = await repo.tasks.updateTask(task.id, {
      title: 'Rapikan backlog bot',
      priority: 'high',
      dueDate: '2026-12-05',
    })

    expect(updated).toMatchObject({
      id: task.id,
      title: 'Rapikan backlog bot',
      priority: 'high',
      dueDate: '2026-12-05',
      createdAt: '2026-12-04T01:41:00.000Z',
      updatedAt: '2026-12-04T02:00:00.000Z',
    })
  })

  it('stamps and clears completedAt when completion flips', async () => {
    let clock = new Date('2026-12-04T01:41:00.000Z')
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false, now: () => clock })
    const task = await repo.tasks.createTask(draft)

    clock = new Date('2026-12-04T03:00:00.000Z')
    const done = await repo.tasks.updateTask(task.id, { completed: true })
    expect(done.completed).toBe(true)
    expect(done.completedAt).toBe('2026-12-04T03:00:00.000Z')

    const reopened = await repo.tasks.updateTask(task.id, { completed: false })
    expect(reopened.completed).toBe(false)
    expect(reopened.completedAt).toBeNull()
  })

  it('deletes and restores the exact prior record', async () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    const task = await repo.tasks.createTask(draft)

    await repo.tasks.deleteTask(task.id)
    expect(repo.tasks.getSnapshot()).toEqual([])

    const restored = await repo.tasks.restoreTask(task)
    expect(restored).toEqual(task)
    expect(repo.tasks.getSnapshot()).toEqual([task])
  })

  it('rejects an update for an unknown task', async () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    await expect(repo.tasks.updateTask('missing', { title: 'Tidak ada' })).rejects.toThrow(/missing/)
  })
})

describe('optimistic writes and rollback', () => {
  it('emits the optimistic snapshot before the latency finishes', async () => {
    const repo = createLocalStorageRepositories({ latencyMs: 20, seed: false })

    const pending = repo.tasks.createTask(draft)
    expect(repo.tasks.getSnapshot()).toHaveLength(1)

    await pending
    expect(repo.tasks.getSnapshot()).toHaveLength(1)
  })

  it('rolls a failed create back in memory and in storage', async () => {
    const repo = createLocalStorageRepositories({
      latencyMs: 0,
      seed: false,
      failWrites: (operation) => operation === 'task.create',
    })

    await expect(repo.tasks.createTask(draft)).rejects.toThrow(/gagal/i)
    expect(repo.tasks.getSnapshot()).toEqual([])
    expect((stored() as { tasks: unknown[] }).tasks).toEqual([])
  })

  it('rolls a failed update back to the previous record', async () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    const task = await repo.tasks.createTask(draft)

    const failing = createLocalStorageRepositories({
      latencyMs: 0,
      seed: false,
      failWrites: () => true,
    })
    await expect(failing.tasks.updateTask(task.id, { title: 'Berubah' })).rejects.toThrow()
    expect(failing.tasks.getSnapshot()[0].title).toBe('Rapikan backlog')
  })
})

describe('subscriptions', () => {
  it('replays the current snapshot and then every change', async () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    const sizes: number[] = []

    const unsubscribe = repo.tasks.subscribe((tasks) => sizes.push(tasks.length))
    expect(sizes).toEqual([0])

    await repo.tasks.createTask(draft)
    expect(sizes).toEqual([0, 1])

    unsubscribe()
    await repo.tasks.createTask({ ...draft, title: 'Lain' })
    expect(sizes).toEqual([0, 1])
  })

  it('returns a stable snapshot reference between writes', () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    expect(repo.tasks.getSnapshot()).toBe(repo.tasks.getSnapshot())
  })
})

describe('habit writes', () => {
  it('creates a habit with zeroed streak fields', async () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    const habit = await repo.habits.createHabit(habitDraft)

    expect(habit).toMatchObject({
      ...habitDraft,
      archived: false,
      currentStreak: 0,
      longestStreak: 0,
      lastCompletedDate: null,
      origin: 'web',
    })
  })

  it('checks in with the deterministic log id and increments once', async () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    const habit = await repo.habits.createHabit(habitDraft)

    const first = await repo.habitLogs.checkIn(habit.id, '2026-12-04')
    expect(first.habit.currentStreak).toBe(1)
    expect(first.log.id).toBe(`${habit.id}_2026-12-04`)
    expect(first.log.completed).toBe(true)

    const again = await repo.habitLogs.checkIn(habit.id, '2026-12-04')
    expect(again.habit.currentStreak).toBe(1)
    expect(repo.habitLogs.getSnapshot()).toHaveLength(1)
  })

  it('extends a streak on the next WITA day', async () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    const habit = await repo.habits.createHabit(habitDraft)

    await repo.habitLogs.checkIn(habit.id, '2026-12-04')
    const next = await repo.habitLogs.checkIn(habit.id, '2026-12-05')

    expect(next.habit.currentStreak).toBe(2)
    expect(next.habit.longestStreak).toBe(2)
    expect(repo.habitLogs.getSnapshot()).toHaveLength(2)
  })

  it('undoes a check-in and rewinds the streak', async () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    const habit = await repo.habits.createHabit(habitDraft)

    await repo.habitLogs.checkIn(habit.id, '2026-12-04')
    await repo.habitLogs.checkIn(habit.id, '2026-12-05')

    const undone = await repo.habitLogs.undoCheckIn(habit.id, '2026-12-05')
    expect(undone.currentStreak).toBe(1)
    expect(undone.lastCompletedDate).toBe('2026-12-04')
    expect(repo.habitLogs.getSnapshot()).toHaveLength(1)

    const emptied = await repo.habitLogs.undoCheckIn(habit.id, '2026-12-04')
    expect(emptied.currentStreak).toBe(0)
    expect(emptied.lastCompletedDate).toBeNull()
    expect(repo.habitLogs.getSnapshot()).toHaveLength(0)
  })

  it('is a no-op when undoing a day that was never checked in', async () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    const habit = await repo.habits.createHabit(habitDraft)

    const result = await repo.habitLogs.undoCheckIn(habit.id, '2026-12-04')
    expect(result.currentStreak).toBe(0)
    expect(repo.habitLogs.getSnapshot()).toEqual([])
  })

  it('refuses a check-in for an archived habit', async () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    const habit = await repo.habits.createHabit(habitDraft)
    await repo.habits.updateHabit(habit.id, { archived: true })

    await expect(repo.habitLogs.checkIn(habit.id, '2026-12-04')).rejects.toThrow(/arsip/i)
  })

  it('archives a habit while keeping its history', async () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0, seed: false })
    const habit = await repo.habits.createHabit(habitDraft)
    await repo.habitLogs.checkIn(habit.id, '2026-12-04')

    const archived = await repo.habits.updateHabit(habit.id, { archived: true })
    expect(archived.archived).toBe(true)
    expect(repo.habitLogs.getSnapshot()).toHaveLength(1)
  })
})

describe('profile', () => {
  it('returns the seeded profile', () => {
    const repo = createLocalStorageRepositories({ latencyMs: 0 })
    expect(repo.profile.getSnapshot()).toMatchObject({
      displayName: expect.any(String),
      email: expect.any(String),
      theme: 'system',
      timezone: 'Asia/Makassar',
    })
  })

  it('saves a partial profile and bumps updatedAt', async () => {
    let clock = new Date('2026-12-04T01:41:00.000Z')
    const repo = createLocalStorageRepositories({ latencyMs: 0, now: () => clock })

    clock = new Date('2026-12-04T05:00:00.000Z')
    const saved = await repo.profile.saveProfile({ theme: 'dark' })

    expect(saved.theme).toBe('dark')
    expect(saved.updatedAt).toBe('2026-12-04T05:00:00.000Z')
    expect(repo.profile.getSnapshot()?.theme).toBe('dark')
  })
})
