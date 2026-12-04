import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/use-auth'
import { RouteFallback } from '@/shared/ui/route-fallback'
import { RepositoryProvider } from './RepositoryProvider'

/**
 * Route guard for the whole app shell.
 *
 * While the Auth session resolves it shows the page skeleton; a signed-out
 * visitor is bounced to `/login` with the attempted location so the login screen
 * can return them there. Signed-in users get the live repository bundle.
 */
export function RequireAuth() {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="mx-auto mt-24 w-full max-w-3xl px-6">
        <RouteFallback />
      </div>
    )
  }

  if (user === null) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return (
    <RepositoryProvider key={user.uid} uid={user.uid}>
      <Outlet />
    </RepositoryProvider>
  )
}