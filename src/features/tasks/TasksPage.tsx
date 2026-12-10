import { ListChecks, PartyPopper, SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNow } from '@/shared/hooks/use-now'
import { getWitaDateKey } from '@/shared/lib/wita-date'
import { useToast } from '@/shared/store/use-toast-store'
import { Button } from '@/shared/ui/button'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import { EmptyState } from '@/shared/ui/empty-state'
import { PageHeader } from '@/shared/ui/page-header'
import { QuickAddTask } from './quick-add-task'
import { TaskFilters } from './task-filters'
import { isDefaultTaskFilters, useTaskFilterStore, useTaskFilters } from './task-filter-store'
import { TaskList } from './task-list'
import { countTaskFacets, getTaskCategoryOptions, selectVisibleTasks } from './task-selectors'
import { useTasks } from './use-tasks'
import type { Task, TaskPatch } from './task-schema'

export function TasksPage() {
  const now = useNow(60_000)
  const todayKey = getWitaDateKey(now)
  const { tasks, createTask, updateTask, deleteTask, restoreTask } = useTasks()
  const filters = useTaskFilters()
  const resetFilters = useTaskFilterStore((state) => state.reset)
  const setStatus = useTaskFilterStore((state) => state.setStatus)
  const { notify } = useToast()
  const [pendingDelete, setPendingDelete] = useState<Task | null>(null)

  const visible = useMemo(
    () => selectVisibleTasks(tasks, filters, todayKey),
    [tasks, filters, todayKey],
  )
  const counts = useMemo(() => countTaskFacets(tasks, filters, todayKey), [tasks, filters, todayKey])
  const categoryOptions = useMemo(() => getTaskCategoryOptions(tasks), [tasks])
  const categoryLabels = useMemo(
    () => categoryOptions.map((option) => option.label),
    [categoryOptions],
  )

  const activeCount = tasks.filter((task) => !task.completed).length
  const completedCount = tasks.length - activeCount
  const nextOrder = tasks.reduce((highest, task) => Math.max(highest, task.order), -1) + 1

  const reportFailure = (title: string): void => {
    notify({
      title,
      description: 'Perubahan dibatalkan dan daftar kembali seperti semula. Coba lagi.',
      tone: 'danger',
    })
  }

  const handleToggle = (task: Task): void => {
    void updateTask(task.id, { completed: !task.completed }).catch(() => {
      reportFailure(task.completed ? 'Gagal membuka task' : 'Gagal menyelesaikan task')
    })
  }

  const handleUpdate = (task: Task, patch: TaskPatch): void => {
    void updateTask(task.id, patch).catch(() => reportFailure('Gagal menyimpan perubahan task'))
  }

  const handleConfirmDelete = async (): Promise<void> => {
    const task = pendingDelete
    if (!task) return

    setPendingDelete(null)

    try {
      await deleteTask(task.id)
      notify({
        title: 'Task dihapus',
        description: task.title,
        action: {
          label: 'Urungkan',
          onSelect: () => {
            void restoreTask(task).catch(() => reportFailure('Gagal mengembalikan task'))
          },
        },
      })
    } catch {
      reportFailure('Gagal menghapus task')
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Task"
        description="Semua task dalam satu daftar. Urutan mengikuti yang kamu atur, bukan tenggat — tenggat hanya menandai mana yang mendesak."
        meta={
          tasks.length === 0
            ? 'Belum ada task'
            : `${activeCount} aktif · ${completedCount} selesai`
        }
      />

      <QuickAddTask nextOrder={nextOrder} categories={categoryLabels} onCreate={createTask} />

      <TaskFilters counts={counts} categories={categoryOptions} />

      <section aria-label="Daftar task" className="bento px-2 py-3 sm:px-3">
        {visible.length > 0 ? (
          <TaskList
            tasks={visible}
            todayKey={todayKey}
            categories={categoryLabels}
            onToggle={handleToggle}
            onUpdate={handleUpdate}
            onRequestDelete={setPendingDelete}
          />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="Belum ada task"
            description="Task yang kamu tambahkan akan muncul di sini, lengkap dengan prioritas dan tenggatnya."
            className="py-14"
          />
        ) : isDefaultTaskFilters(filters) ? (
          <EmptyState
            icon={PartyPopper}
            title="Semua task selesai"
            description="Tidak ada task aktif yang tersisa. Kamu bisa lihat riwayat task selesai kapan saja."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStatus('completed')}
              >
                Lihat task selesai
              </Button>
            }
            className="py-14"
          />
        ) : (
          <EmptyState
            icon={SearchX}
            title="Tidak ada task yang cocok"
            description="Kombinasi filter ini tidak menyisakan satu task pun. Longgarkan filternya untuk melihat sisanya."
            action={
              <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                Reset filter
              </Button>
            }
            className="py-12"
          />
        )}
      </section>

      <Dialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
      >
        <DialogContent>
          <DialogBody className="pt-5">
            <DialogHeader>
              <DialogTitle>Hapus task ini?</DialogTitle>
              <DialogDescription>
                {pendingDelete ? `"${pendingDelete.title}"` : 'Task ini'} akan dihapus dari daftar.
                Kamu punya 5 detik untuk mengurungkannya lewat notifikasi setelah ini.
              </DialogDescription>
            </DialogHeader>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Batal
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                void handleConfirmDelete()
              }}
            >
              Hapus task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
