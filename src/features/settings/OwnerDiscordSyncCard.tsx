import { Copy, Send, WifiOff } from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'
import { cn } from '@/shared/lib/utils'
import { useNow } from '@/shared/hooks/use-now'
import { useRepositoryBundle } from '@/shared/repositories/use-repositories'
import type { DiscordSyncDoc } from '@/shared/repositories/types'
import { useToast } from '@/shared/store/use-toast-store'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'

const NOOP_SUBSCRIBE = (): (() => void) => () => undefined
const NO_DOC = (): DiscordSyncDoc | null => null

function formatRelative(iso: string, now: Date): string {
  const diffMs = now.getTime() - new Date(iso).getTime()
  if (!Number.isFinite(diffMs)) return '—'

  const seconds = Math.max(0, Math.round(diffMs / 1000))
  if (seconds < 60) return `${seconds} detik lalu`

  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} menit lalu`

  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`

  return `${Math.round(hours / 24)} hari lalu`
}

/**
 * Owner-only, read-only status of `taskja-bot`.
 *
 * The client can never write `meta/discordSync` (Firestore rules deny it), so
 * this card renders and copies the live document. The test button writes
 * `meta/outboundPing`, which taskja-bot watches and echoes to the Discord channel.
 */
export function OwnerDiscordSyncCard() {
  const bundle = useRepositoryBundle()
  const syncStore = bundle?.discordSync
  const doc = useSyncExternalStore(
    syncStore?.subscribe ?? NOOP_SUBSCRIBE,
    syncStore?.getSnapshot ?? NO_DOC,
    NO_DOC,
  )

  const now = useNow(15_000)
  const { notify } = useToast()
  const [pending, setPending] = useState(false)

  if (doc === null) {
    return (
      <EmptyState
        icon={WifiOff}
        title="Status bot belum tersedia"
        description="taskja-bot belum mengirim data sinkron untuk akun ini. Coba lagi setelah bot online."
      />
    )
  }

  const handleCopy = async (): Promise<void> => {
    if (!doc.activeEmbedMessageId) return
    try {
      await navigator.clipboard.writeText(doc.activeEmbedMessageId)
      notify({ title: 'ID disalin', tone: 'success' })
    } catch {
      notify({
        title: 'Gagal menyalin',
        description: 'Salin ID pesan secara manual.',
        tone: 'danger',
      })
    }
  }

  const handleTestNotification = async (): Promise<void> => {
    if (!bundle) return

    setPending(true)
    try {
      await bundle.sendOutboundPing()
      notify({
        title: 'Notifikasi tes terkirim',
        description: 'taskja-bot akan menyalurkannya ke channel saat bot online.',
        tone: 'success',
      })
    } catch (error) {
      notify({
        title: 'Gagal mengirim notifikasi',
        description: error instanceof Error ? error.message : 'Coba lagi sebentar lagi.',
        tone: 'danger',
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-3">
        <span aria-hidden="true" className="relative grid size-2.5 place-items-center">
          {doc.botOnline ? (
            <span className="absolute inline-flex size-2.5 animate-ping rounded-full bg-success/60" />
          ) : null}
          <span
            className={cn(
              'size-2.5 rounded-full',
              doc.botOnline ? 'bg-success' : 'bg-muted-foreground',
            )}
          />
        </span>
        <Badge variant={doc.botOnline ? 'success' : 'warning'}>
          {doc.botOnline ? 'Online' : 'Offline'}
        </Badge>
        <span className="tabular text-[0.75rem] text-muted-foreground">
          Detak terakhir {formatRelative(doc.lastHeartbeat, now)}
        </span>
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
        <div className="min-w-0 border-t border-border pt-2.5">
          <dt className="text-[0.75rem] text-muted-foreground">Sinkron terakhir</dt>
          <dd className="tabular mt-0.5 text-sm font-medium">
            {formatRelative(doc.lastSyncedAt, now)}
          </dd>
        </div>
        <div className="min-w-0 border-t border-border pt-2.5">
          <dt className="text-[0.75rem] text-muted-foreground">Pesan embed aktif</dt>
          <dd className="mt-1.5">
            {doc.activeEmbedMessageId ? (
              <div className="flex items-center gap-2">
                <code
                  title={doc.activeEmbedMessageId}
                  className="tabular min-w-0 flex-1 truncate rounded-lg border border-border bg-muted/50 px-2.5 py-2 text-[0.75rem] text-foreground"
                >
                  {doc.activeEmbedMessageId}
                </code>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Salin ID pesan embed"
                  onClick={() => {
                    void handleCopy()
                  }}
                >
                  <Copy aria-hidden="true" className="size-4" />
                </Button>
              </div>
            ) : (
              <span className="text-sm text-muted-foreground">Belum ada pesan aktif</span>
            )}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending || !bundle}
          onClick={() => {
            void handleTestNotification()
          }}
        >
          <Send aria-hidden="true" className="size-4" />
          {pending ? 'Mengirim…' : 'Kirim notifikasi tes'}
        </Button>
      </div>

      <p className="mt-4 text-[0.6875rem] leading-relaxed text-muted-foreground">
        Dikelola oleh taskja-bot. Kartu ini hanya bisa dibaca; tombol tes menulis permintaan
        ping yang diproses bot.
      </p>
    </div>
  )
}