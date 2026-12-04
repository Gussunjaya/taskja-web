import type { ReadableStore } from './types'

/** Readable store plus the write side the repositories use to publish snapshots. */
export type InternalStore<T> = ReadableStore<T> & { set: (next: T) => void }

export function createStore<T>(initial: T): InternalStore<T> {
  let value = initial
  const listeners = new Set<(state: T) => void>()

  return {
    getSnapshot: () => value,
    subscribe(listener) {
      listeners.add(listener)
      // Replay immediately: a hook that mounts mid-flight still gets a snapshot.
      listener(value)
      return () => {
        listeners.delete(listener)
      }
    },
    set(next) {
      if (Object.is(next, value)) return
      value = next
      for (const listener of listeners) listener(value)
    },
  }
}
