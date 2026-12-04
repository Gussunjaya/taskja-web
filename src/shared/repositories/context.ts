import { createContext } from 'react'
import type { FirestoreRepositoryBundle } from './firestore-repo'

/** Present only inside `<RepositoryProvider>`; null in local/mock and in tests. */
export const RepositoryBundleContext = createContext<FirestoreRepositoryBundle | null>(null)