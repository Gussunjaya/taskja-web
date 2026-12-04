import { useContext } from 'react'
import { RepositoryBundleContext } from './context'
import type { FirestoreRepositoryBundle } from './firestore-repo'

/**
 * The signed-in user's live Firestore bundle, or null when the UI runs against
 * the localStorage repository (tests, non-React callers).
 */
export function useRepositoryBundle(): FirestoreRepositoryBundle | null {
  return useContext(RepositoryBundleContext)
}