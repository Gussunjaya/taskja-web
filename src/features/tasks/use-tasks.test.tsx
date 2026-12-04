import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { createLocalStorageRepositories } from '@/shared/repositories/local-storage-repo'
import type { Task } from './task-schema'
import type { TaskDraft } from './task-schema'
import { useTasks } from './use-tasks'

const draft: TaskDraft = {
  title: 'Rapikan backlog',
  priority: 'medium',
  dueDate: null,
  order: 0,
}

function createRepo(overrides: Parameters<typeof createLocalStorageRepositories>[0] = {}) {
  return createLocalStorageRepositories({ latencyMs: 0, seed: false, ...overrides })
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('useTasks', () => {
  it('renders the current snapshot and follows external writes', async () => {
    const repo = createRepo()
    const { result } = renderHook(() => useTasks(repo.tasks))

    expect(result.current.tasks).toEqual([])

    await act(async () => {
      await repo.tasks.createTask(draft)
    })

    expect(result.current.tasks.map((task) => task.title)).toEqual(['Rapikan backlog'])
  })

  it('replays the snapshot to a hook mounted after a write', async () => {
    const repo = createRepo()
    await repo.tasks.createTask(draft)

    const { result } = renderHook(() => useTasks(repo.tasks))

    expect(result.current.tasks).toHaveLength(1)
  })

  it('shows the optimistic row before the round-trip resolves', async () => {
    const repo = createRepo({ latencyMs: 40 })
    const { result } = renderHook(() => useTasks(repo.tasks))

    let pending: Promise<Task> | undefined
    act(() => {
      pending = result.current.createTask(draft)
    })

    expect(result.current.tasks).toHaveLength(1)

    await act(async () => {
      await pending
    })

    expect(result.current.tasks).toHaveLength(1)
  })

  it('rolls the optimistic row back when the write fails', async () => {
    const repo = createRepo({ failWrites: (operation) => operation === 'task.create' })
    const { result } = renderHook(() => useTasks(repo.tasks))

    await act(async () => {
      await expect(result.current.createTask(draft)).rejects.toThrow(/gagal/i)
    })

    expect(result.current.tasks).toEqual([])
  })

  it('updates, deletes and restores through the exposed mutations', async () => {
    const repo = createRepo()
    const { result } = renderHook(() => useTasks(repo.tasks))

    let created: Task | undefined
    await act(async () => {
      created = await result.current.createTask(draft)
    })

    const task = created as Task

    await act(async () => {
      await result.current.updateTask(task.id, { completed: true })
    })
    expect(result.current.tasks[0]?.completed).toBe(true)

    await act(async () => {
      await result.current.deleteTask(task.id)
    })
    expect(result.current.tasks).toEqual([])

    await act(async () => {
      await result.current.restoreTask(task)
    })
    expect(result.current.tasks.map((entry) => entry.id)).toEqual([task.id])
  })
})
