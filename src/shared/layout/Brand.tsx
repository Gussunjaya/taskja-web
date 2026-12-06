import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/shared/lib/utils'
import { PeriodicSlice } from '@/components/motion/PeriodicSlice'

type BrandProps = {
  /** Hides the wordmark for the collapsed rail while keeping it readable by screen readers. */
  collapsed?: boolean
  className?: string
}

export function Brand({ collapsed = false, className }: BrandProps) {
  return (
    <Link
      to="/"
      aria-label="Taskja — hari ini"
      className={cn(
        'flex min-w-0 items-center gap-2.5 rounded-xl outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-ring/50',
        className,
      )}
    >
      <PeriodicSlice>
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm"
        >
          <Check className="size-[18px]" strokeWidth={3.25} />
        </span>
      </PeriodicSlice>
      <span className={cn('min-w-0', collapsed && 'sr-only')}>
        <span className="block font-display text-[0.9375rem] font-bold leading-none tracking-tight">
          Taskja
        </span>
        <span className="mt-1 block text-[0.6875rem] font-medium leading-none text-muted-foreground">
          Ruang harian
        </span>
      </span>
    </Link>
  )
}
