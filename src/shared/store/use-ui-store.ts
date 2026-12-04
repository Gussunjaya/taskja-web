import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'light' | 'dark' | 'system'

type UiState = {
  theme: Theme
  sidebarCollapsed: boolean
  mobileDrawerOpen: boolean
  setTheme: (theme: Theme) => void
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  openDrawer: () => void
  closeDrawer: () => void
}

/**
 * UI-only state. Server data never lives here — it comes from the repository
 * layer (localStorage in Phase 3, Firestore listeners in Phase 4).
 * Only `theme` and `sidebarCollapsed` are persisted.
 */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: 'system',
      sidebarCollapsed: false,
      mobileDrawerOpen: false,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      openDrawer: () => set({ mobileDrawerOpen: true }),
      closeDrawer: () => set({ mobileDrawerOpen: false }),
    }),
    {
      name: 'taskja-ui',
      version: 1,
      partialize: (state) => ({ theme: state.theme, sidebarCollapsed: state.sidebarCollapsed }),
    },
  ),
)
