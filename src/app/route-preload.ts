/**
 * Warm the lazy route chunks ahead of navigation. PageTransition uses
 * AnimatePresence `mode="wait"`, so a cold chunk would leave a blank gap
 * between the exit and enter animations on the first visit to a route.
 */
const PRELOADERS: Record<string, () => Promise<unknown>> = {
  '/': () => import('@/features/overview/TodayOverviewPage'),
  '/tasks': () => import('@/features/tasks/TasksPage'),
  '/habits': () => import('@/features/habits/HabitsPage'),
  '/settings': () => import('@/features/settings/SettingsPage'),
}

/** Fire-and-forget chunk warm-up for a route path (intent or idle). */
export function preloadPage(pathname: string): void {
  void PRELOADERS[pathname]?.().catch(() => undefined)
}

function preloadAllPages(): void {
  for (const pathname of Object.keys(PRELOADERS)) preloadPage(pathname)
}

// This module is imported eagerly (NavList), so the idle warm-up is scheduled
// once shortly after app start, before the user navigates anywhere.
if (typeof window !== 'undefined') {
  const idleCallback = window.requestIdleCallback?.bind(window)
  if (idleCallback) {
    idleCallback(preloadAllPages, { timeout: 3000 })
  } else {
    window.setTimeout(preloadAllPages, 1500)
  }
}
