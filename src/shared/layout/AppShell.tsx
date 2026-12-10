import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { RouteFallback } from '@/shared/ui/route-fallback'
import { DesktopSidebar } from './DesktopSidebar'
import { MobileDrawer } from './MobileDrawer'
import { TopBar } from './TopBar'
import { PageTransition } from '@/components/motion/PageTransition'
import { CursorAura } from '@/components/motion/CursorAura'

export function AppShell() {
  return (
    <div className="flex min-h-dvh">
      <CursorAura />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-border focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg"
      >
        Lewati ke konten utama
      </a>

      <DesktopSidebar />
      <MobileDrawer />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />

        <main id="main-content" className="flex-1 px-4 pb-14 pt-6 sm:px-6 lg:px-8 lg:pt-8">
          <div className="mx-auto w-full max-w-[1180px]">
            {/* Suspense stays INSIDE PageTransition: suspending on a lazy route
                must not unmount AnimatePresence mid-exit, or the entered page
                is left stuck at its exit state (opacity 0). */}
            <PageTransition>
              <Suspense fallback={<RouteFallback />}>
                <Outlet />
              </Suspense>
            </PageTransition>
          </div>
        </main>

        <footer className="px-4 pb-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1180px] text-[0.6875rem] leading-relaxed text-muted-foreground">
            Taskja <span className="tabular">v0.1.0</span> — semua tanggal memakai zona waktu{' '}
            <span className="font-medium">Asia/Makassar</span>.
          </div>
        </footer>
      </div>
    </div>
  )
}
