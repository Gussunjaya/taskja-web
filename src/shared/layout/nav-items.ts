import { LayoutGrid, ListChecks, Repeat, Settings } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  /** Only the overview matches `/` exactly; the rest match their subtree. */
  end?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Hari ini', icon: LayoutGrid, end: true },
  { to: '/tasks', label: 'Tasks', icon: ListChecks },
  { to: '/habits', label: 'Habits', icon: Repeat },
  { to: '/settings', label: 'Pengaturan', icon: Settings },
]
