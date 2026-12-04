import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { springDrawer } from '@/shared/motion/presets'
import { useUiStore } from '@/shared/store/use-ui-store'
import { buttonVariants } from '@/shared/ui/button-variants'
import { Brand } from './Brand'
import { NavList } from './NavList'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'textarea:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export function MobileDrawer() {
  const open = useUiStore((state) => state.mobileDrawerOpen)
  const closeDrawer = useUiStore((state) => state.closeDrawer)
  const { pathname } = useLocation()
  const panelRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  // Any route change closes the drawer, including browser back/forward.
  useEffect(() => {
    closeDrawer()
  }, [pathname, closeDrawer])

  useEffect(() => {
    if (!open) return

    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeDrawer()
        return
      }

      if (event.key !== 'Tab' || !panelRef.current) return

      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.offsetParent !== null)

      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [open, closeDrawer])

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <motion.button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={closeDrawer}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 size-full cursor-default bg-foreground/25 backdrop-blur-sm"
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={springDrawer}
            className="relative flex h-full w-[min(19rem,86vw)] flex-col border-r border-border bg-sidebar shadow-2xl overscroll-contain"
          >
            <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
              <Brand />
              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeDrawer}
                aria-label="Tutup menu navigasi"
                className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
              >
                <X aria-hidden="true" className="size-[18px]" />
              </button>
            </div>

            <NavList
              id="mobile-navigation"
              layoutIdPrefix="nav-mobile"
              onNavigate={closeDrawer}
              className="py-3"
            />

            <p className="mt-auto border-t border-border p-4 text-[0.6875rem] leading-snug text-muted-foreground">
              Hari berganti <span className="tabular font-medium">00.00 WITA</span> — zona waktu
              Asia/Makassar.
            </p>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  )
}
