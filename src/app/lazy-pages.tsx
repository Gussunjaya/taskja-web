import { lazy } from 'react'

/**
 * Route components resolved on demand. Kept in their own module so the router
 * file exports only the router object — mixing component exports with a plain
 * object breaks Fast Refresh.
 */
export const TodayOverviewPage = lazy(async () => ({
  default: (await import('@/features/overview/TodayOverviewPage')).TodayOverviewPage,
}))

export const TasksPage = lazy(async () => ({
  default: (await import('@/features/tasks/TasksPage')).TasksPage,
}))

export const HabitsPage = lazy(async () => ({
  default: (await import('@/features/habits/HabitsPage')).HabitsPage,
}))

export const SettingsPage = lazy(async () => ({
  default: (await import('@/features/settings/SettingsPage')).SettingsPage,
}))

export const LoginPage = lazy(async () => ({
  default: (await import('@/features/auth/LoginPage')).LoginPage,
}))

