import { Suspense } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import { AppShell } from '@/shared/layout/AppShell'
import { RouteFallback } from '@/shared/ui/route-fallback'
import {
  HabitsPage,
  LoginPage,
  SettingsPage,
  TasksPage,
  TodayOverviewPage,
} from './lazy-pages'
import { NotFoundPage } from './NotFoundPage'

/**
 * Phase 1 route map. Auth guarding arrives with Firebase in Phase 4 — adding a
 * guard now would redirect every route to /login with no auth provider behind it.
 *
 * Page chunks resolve inside the layout's Suspense boundary, so navigation shows
 * a skeleton in the page area while the shell stays mounted.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <TodayOverviewPage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'habits', element: <HabitsPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/login',
    element: (
      <Suspense fallback={<RouteFallback className="mx-auto mt-16 max-w-3xl px-6" />}>
        <LoginPage />
      </Suspense>
    ),
  },
])
