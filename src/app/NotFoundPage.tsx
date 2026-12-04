import { Info } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60dvh] w-full max-w-md items-center">
      <section className="bento w-full">
        <EmptyState
          icon={Info}
          title="Halaman tidak ditemukan"
          description="Alamat ini tidak ada di Taskja. Kembali ke ringkasan hari ini untuk melanjutkan."
          className="py-12"
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/">Buka hari ini</Link>
            </Button>
          }
        />
      </section>
    </div>
  )
}
