import { motion } from 'framer-motion'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { springDrawer } from '@/shared/motion/presets'
import { useUiStore } from '@/shared/store/use-ui-store'
import { Button } from '@/shared/ui/button'
import { Tooltip } from '@/shared/ui/tooltip'
import { Brand } from './Brand'
import { NavList } from './NavList'

const EXPANDED_WIDTH = 268
const COLLAPSED_WIDTH = 80

export function DesktopSidebar() {
  const collapsed = useUiStore((state) => state.sidebarCollapsed)
  const toggleSidebar = useUiStore((state) => state.toggleSidebar)

  return (
    <div className="sticky top-0 hidden h-dvh shrink-0 lg:block">
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH }}
        transition={springDrawer}
        className="flex h-dvh flex-col overflow-hidden border-r border-border bg-sidebar"
      >
        <div className={cn('flex h-16 shrink-0 items-center px-4', collapsed && 'justify-center px-2')}>
          <Brand collapsed={collapsed} />
        </div>

        <NavList collapsed={collapsed} layoutIdPrefix="nav-desktop" className="py-2" />

        <div
          className={cn(
            'mt-auto flex items-center gap-2 border-t border-border p-3',
            collapsed ? 'justify-center' : 'justify-between',
          )}
        >
          {collapsed ? null : (
            <p className="min-w-0 text-[0.6875rem] leading-snug text-muted-foreground">
              Hari berganti <span className="tabular font-medium">00.00 WITA</span>
            </p>
          )}
          <Tooltip label={collapsed ? 'Perbesar sidebar' : 'Perkecil sidebar'} side="right">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={toggleSidebar}
              aria-label={collapsed ? 'Perbesar sidebar' : 'Perkecil sidebar'}
            >
              {collapsed ? (
                <PanelLeftOpen aria-hidden="true" className="size-[18px]" />
              ) : (
                <PanelLeftClose aria-hidden="true" className="size-[18px]" />
              )}
            </Button>
          </Tooltip>
        </div>
      </motion.aside>
    </div>
  )
}
