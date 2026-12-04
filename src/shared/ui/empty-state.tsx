import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-4 py-9 text-center', className)}>
      <span
        aria-hidden="true"
        className="grid size-11 place-items-center rounded-2xl border border-border bg-muted/50 text-muted-foreground"
      >
        <Icon className="size-[18px]" strokeWidth={1.75} />
      </span>
      <div className="max-w-[19rem] space-y-1.5">
        <p className="font-display text-sm font-semibold text-foreground">{title}</p>
        <p className="text-[0.8125rem] leading-relaxed text-pretty text-muted-foreground">
          {description}
        </p>
      </div>
      {action}
    </div>
  )
}
