import { motion } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import { cn } from '@/shared/lib/utils'
import { preloadPage } from '@/app/route-preload'
import { springSoft } from '@/shared/motion/presets'
import { NAV_ITEMS } from './nav-items'

type NavListProps = {
  collapsed?: boolean
  /** Unique per mounted list so the sliding pill never jumps between sidebar and drawer. */
  layoutIdPrefix: string
  onNavigate?: () => void
  id?: string
  className?: string
}

export function NavList({
  collapsed = false,
  layoutIdPrefix,
  onNavigate,
  id,
  className,
}: NavListProps) {
  return (
    <nav id={id} aria-label="Navigasi utama" className={cn('flex flex-col gap-1 px-3', className)}>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon

        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            onPointerEnter={() => preloadPage(item.to)}
            onFocus={() => preloadPage(item.to)}
            className={({ isActive }) =>
              cn(
                'group relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring/50',
                collapsed && 'justify-center px-0',
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive ? (
                  <motion.span
                    aria-hidden="true"
                    layoutId={`${layoutIdPrefix}-active-pill`}
                    transition={springSoft}
                    className="absolute inset-0 rounded-xl bg-primary-soft"
                  />
                ) : null}
                <Icon aria-hidden="true" className="relative size-[18px] shrink-0" />
                <span className={cn('relative min-w-0 truncate', collapsed && 'sr-only')}>
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        )
      })}
    </nav>
  )
}
