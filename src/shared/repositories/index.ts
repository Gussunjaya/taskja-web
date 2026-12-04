import { createLocalStorageRepositories } from './local-storage-repo'
import type { RepositoryBundle } from './types'

let activeBundle: RepositoryBundle | null = null

/**
 * Active-repository factory. Components and hooks only ever call this, so the
 * Phase 4 Firestore switch is a change here — not a rewrite across the app.
 *
 * Phases 1-3 always resolve to the localStorage mock: Firebase is not wired yet.
 */
export function getRepositories(): RepositoryBundle {
  if (activeBundle === null) {
    activeBundle = createLocalStorageRepositories()
  }

  return activeBundle
}
