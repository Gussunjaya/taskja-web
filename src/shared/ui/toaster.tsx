import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { springSoft } from '@/shared/motion/presets'
import { cn } from '@/shared/lib/utils'
import { useToast, useToasts, type Toast, type ToastTone } from '@/shared/store/use-toast-store'

const TONE_STYLES: Record<ToastTone, { icon: LucideIcon; className: string }> = {
  neutral: { icon: Info, className: 'bg-muted text-muted-foreground' },
  success: { icon: CheckCircle2, className: 'bg-success-soft text-success' },
  danger: { icon: TriangleAlert, className: 'bg-destructive-soft text-destructive' },
}

function ToastRow({ toast }: { toast: Toast }) {
  const { dismiss } = useToast()
  const tone = TONE_STYLES[toast.tone ?? 'neutral']
  const Icon = tone.icon

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.97, transition: { duration: 0.16 } }}
      transition={springSoft}
      className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-[var(--card-shadow-hover)]"
    >
      <span
        aria-hidden="true"
        className={cn('mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl', tone.className)}
      >
        <Icon className="size-4" strokeWidth={2} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[0.8125rem] font-semibold leading-snug text-foreground">{toast.title}</p>
        {toast.description ? (
          <p className="mt-0.5 text-[0.75rem] leading-relaxed text-muted-foreground">
            {toast.description}
          </p>
        ) : null}

        {toast.action ? (
          <button
            type="button"
            onClick={() => {
              toast.action?.onSelect()
              dismiss(toast.id)
            }}
            className="mt-2 rounded-lg text-[0.75rem] font-semibold text-primary underline-offset-4 hover:underline"
          >
            {toast.action.label}
          </button>
        ) : null}
      </div>

      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        aria-label="Tutup notifikasi"
        className="-m-1 grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <X aria-hidden="true" className="size-3.5" />
      </button>
    </motion.li>
  )
}

/**
 * Mounted once in `App`. The live region stays in the DOM even when empty so
 * screen readers announce the first toast instead of missing the node creation.
 */
export function Toaster() {
  const toasts = useToasts()

  return (
    <div
      role="region"
      aria-label="Notifikasi"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6"
    >
      <ul className="flex w-full flex-col items-end gap-2">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <ToastRow key={toast.id} toast={toast} />
          ))}
        </AnimatePresence>
      </ul>
    </div>
  )
}
