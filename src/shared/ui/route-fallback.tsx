import { cn } from '@/shared/lib/utils'

/**
 * Shown while a lazily imported page chunk downloads. Mirrors the page header +
 * bento rhythm so the transition reads as the same screen filling in, not a
 * generic spinner. `animate-pulse` is neutralised by the reduced-motion rule in
 * globals.css, so this degrades to a static skeleton.
 */
export function RouteFallback({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn('space-y-5', className)}
    >
      <span className="sr-only">Memuat halaman</span>

      <div aria-hidden="true" className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2.5">
          <div className="h-7 w-44 animate-pulse rounded-lg bg-muted sm:w-56" />
          <div className="h-3.5 w-64 animate-pulse rounded bg-muted/70 sm:w-80" />
        </div>
        <div className="h-3 w-24 animate-pulse rounded bg-muted/70" />
      </div>

      <div aria-hidden="true" className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <div className="bento space-y-4 lg:col-span-7">
          <div className="h-4 w-32 animate-pulse rounded bg-muted" />
          <div className="space-y-2.5 border-t border-border pt-4">
            <div className="h-3.5 w-full animate-pulse rounded bg-muted/70" />
            <div className="h-3.5 w-4/5 animate-pulse rounded bg-muted/70" />
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted/70" />
          </div>
        </div>
        <div className="bento space-y-4 lg:col-span-5">
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
          <div className="space-y-2.5 border-t border-border pt-4">
            <div className="h-3.5 w-full animate-pulse rounded bg-muted/70" />
            <div className="h-3.5 w-3/4 animate-pulse rounded bg-muted/70" />
          </div>
        </div>
      </div>
    </div>
  )
}
