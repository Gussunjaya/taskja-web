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
import { RequireAuth } from './RequireAuth'

/**
 * Route map. Production routes sit behind `RequireAuth`, which resolves the
 * Firebase session and mounts the Firestore repository bundle; `/login` is the
 * only public route.
 *
 * Page chunks resolve inside the layout's Suspense boundary, so navigation shows
 * a skeleton in the page area while the shell stays mounted.
 */
export const router = createBrowserRouter([
  {
    element: <RequireAuth />,
    children: [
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