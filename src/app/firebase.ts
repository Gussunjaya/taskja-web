import { getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, type Auth } from 'firebase/auth'
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'

/**
 * Firebase entry point. No analytics, no Cloud Functions — Auth plus Firestore
 * only, on the Spark plan.
 *
 * `initializeFirestore` (not `getFirestore`) is used once here because the
 * persistent multi-tab cache has to be installed at construction time.
 */

export type FirebaseServices = {
  app: FirebaseApp
  auth: Auth
  db: Firestore
}

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const missingKeys = Object.entries(config)
  .filter(([, value]) => !value)
  .map(([key]) => key)

/** Non-null when `.env.local` is absent or incomplete; the login screen shows it. */
export const firebaseConfigError: string | null =
  missingKeys.length === 0
    ? null
    : `Konfigurasi Firebase belum lengkap (${missingKeys.join(', ')}). Isi .env.local dari .env.example.`

let services: FirebaseServices | null = null

/** Null instead of throwing: the app must still render its config-error login screen. */
export function getFirebaseServices(): FirebaseServices | null {
  if (firebaseConfigError !== null) return null

  if (services === null) {
    const app = getApps()[0] ?? initializeApp(config)
    const auth = getAuth(app)
    const db = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    })

    services = { app, auth, db }
  }

  return services
}

export function requireFirebaseServices(): FirebaseServices {
  const resolved = getFirebaseServices()
  if (resolved === null) {
    throw new Error(firebaseConfigError ?? 'Firebase belum dikonfigurasi.')
  }

  return resolved
}
