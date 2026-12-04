import { useMemo, useSyncExternalStore } from 'react'
import { getRepositories } from '@/shared/repositories'
import type { TaskRepository } from '@/shared/repositories/types'
import { useRepositoryBundle } from '@/shared/repositories/use-repositories'
import type { Task } from './task-schema'

export type TasksController = {
  tasks: Task[]
  createTask: TaskRepository['createTask']
  updateTask: TaskRepository['updateTask']
  deleteTask: TaskRepository['deleteTask']
  restoreTask: TaskRepository['restoreTask']
}

/**
 * The only way the task UI reads and writes task data.
 *
 * `useSyncExternalStore` keeps the snapshot referentially stable between writes
 * (no torn renders) and lets the same code work unchanged when Phase 4 swaps in
 * Firestore `onSnapshot`. Mutations come straight from the repository, which
 * already owns the optimistic-then-rollback behaviour.
 */
export function useTasks(repository?: TaskRepository): TasksController {
  const bundle = useRepositoryBundle()
  const active = repository ?? bundle?.tasks ?? getRepositories().tasks
  const tasks = useSyncExternalStore(active.subscribe, active.getSnapshot, active.getSnapshot)

  return useMemo(
    () => ({
      tasks,
      createTask: active.createTask,
      updateTask: active.updateTask,
      deleteTask: active.deleteTask,
      restoreTask: active.restoreTask,
    }),
    [tasks, active],
  )
}
