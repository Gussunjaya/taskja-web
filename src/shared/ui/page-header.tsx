import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

type PageHeaderProps = {
  title: string
  description?: string
  /** Small factual line on the right — a date, a count, a timezone. */
  meta?: string
  actions?: ReactNode
  className?: string
}

export function PageHeader({ title, description, meta, actions, className }: PageHeaderProps) {
  return (
    <header className={cn('flex flex-wrap items-end justify-between gap-x-6 gap-y-3', className)}>
      <div className="min-w-0">
        <h1 className="font-display text-[1.375rem] font-semibold leading-tight tracking-tight sm:text-[1.625rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-xl text-[0.8125rem] leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {meta ? (
          <p className="tabular text-[0.75rem] font-medium text-muted-foreground">{meta}</p>
        ) : null}
        {actions}
      </div>
    </header>
  )
}
