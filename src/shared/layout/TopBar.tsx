import { Menu } from 'lucide-react'
import { useNow } from '@/shared/hooks/use-now'
import { formatWitaClockLine, formatWitaTime } from '@/shared/lib/wita-date'
import { useUiStore } from '@/shared/store/use-ui-store'
import { Button } from '@/shared/ui/button'
import { ThemeToggle } from './ThemeToggle'

export function TopBar() {
  const openDrawer = useUiStore((state) => state.openDrawer)
  const drawerOpen = useUiStore((state) => state.mobileDrawerOpen)
  const now = useNow()

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="lg:hidden"
          onClick={openDrawer}
          aria-label="Buka menu navigasi"
          aria-expanded={drawerOpen}
          aria-controls="mobile-navigation"
        >
          <Menu aria-hidden="true" className="size-[18px]" />
        </Button>

        <p className="min-w-0 truncate text-[0.75rem] font-medium text-muted-foreground">
          <span className="tabular sm:hidden">{formatWitaTime(now)} WITA</span>
          <span className="tabular hidden sm:inline">{formatWitaClockLine(now)}</span>
        </p>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
