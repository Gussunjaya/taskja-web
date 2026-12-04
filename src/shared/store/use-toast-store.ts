import { create } from 'zustand'

export type ToastTone = 'neutral' | 'success' | 'danger'

export type ToastAction = {
  label: string
  onSelect: () => void
}

export type ToastInput = {
  title: string
  description?: string
  tone?: ToastTone
  action?: ToastAction
  /** 0 keeps the toast until it is dismissed or replaced. */
  durationMs?: number
}

export type Toast = ToastInput & { id: string }

type ToastState = {
  toasts: Toast[]
  notify: (input: ToastInput) => string
  dismiss: (id: string) => void
}

/** One toast stack, capped at four so a burst of failures cannot bury the screen. */
const MAX_TOASTS = 4

const timers = new Map<string, number>()

function clearTimer(id: string): void {
  const handle = timers.get(id)
  if (handle === undefined) return
  window.clearTimeout(handle)
  timers.delete(id)
}

function createId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID()
  return `toast-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export const useToastStore = create<ToastState>()((set, get) => ({
  toasts: [],

  notify: (input) => {
    const id = createId()
    const current = get().toasts
    const overflow = current.length >= MAX_TOASTS ? current.slice(0, current.length - MAX_TOASTS + 1) : []
    const kept = overflow.length > 0 ? current.filter((toast) => !overflow.includes(toast)) : current

    for (const toast of overflow) clearTimer(toast.id)

    set({ toasts: [...kept, { ...input, id }] })

    const duration = input.durationMs ?? 5000
    if (duration > 0) {
      timers.set(
        id,
        window.setTimeout(() => get().dismiss(id), duration),
      )
    }

    return id
  },

  dismiss: (id) => {
    clearTimer(id)
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) }))
  },
}))

/** Read the stack and the two actions; selectors keep re-renders to the list only. */
export function useToasts(): Toast[] {
  return useToastStore((state) => state.toasts)
}

export function useToast(): {
  notify: ToastState['notify']
  dismiss: ToastState['dismiss']
} {
  const notify = useToastStore((state) => state.notify)
  const dismiss = useToastStore((state) => state.dismiss)
  return { notify, dismiss }
}
