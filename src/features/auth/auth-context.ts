import { createContext } from 'react'

/** The auth slice the UI is allowed to see — no Firebase `User` leaks into components. */
export type AuthUser = {
  uid: string
  displayName: string | null
  email: string | null
  photoURL: string | null
}

export type AuthStatus = 'loading' | 'signed-out' | 'signed-in'

export type AuthContextValue = {
  status: AuthStatus
  user: AuthUser | null
  /** Diagnostic copy for a missing `.env.local`; the login button is disabled. */
  configError: string | null
  signIn: () => Promise<void>
  signOut: () => Promise<void>
  signInWithEmail: (email: string, password: string) => Promise<void>
  signUpWithEmail: (email: string, password: string, name: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)