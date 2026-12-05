'use client'

import { ChevronLeft, ChevronRight, Download, Eye, Loader2, Search, Trash2 } from 'lucide-react'
import { useState, type ReactElement } from 'react'

import { AttemptDetailDialog } from './attempt-detail-dialog'

import { useAdminFeedback } from '@/components/admin/common/admin-feedback-provider'
import { AdminPageHeader } from '@/components/admin/shell'
import { ROUTES } from '@/constants'
import { useAdminAttempts, useAdminPlanets, useDeleteAdminAttempt } from '@/hooks/admin'
import { downloadCsvFile } from '@/lib/csv-export'
import { useDebouncedValue } from '@/lib/use-debounced-value'
import { useAuthStore } from '@/store/auth-store'

const PAGE_LIMIT = 20

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}p ${s}s`
}

export function AttemptsAdminView(): ReactElement {
  const isAdmin = useAuthStore((s) => s.user?.role === 'ADMIN')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 300)
  const [level, setLevel] = useState('all')
  const [page, setPage] = useState(1)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionNotice, setActionNotice] = useState<string | null>(null)

  const { data, isLoading, error } = useAdminAttempts({
    q: debouncedSearch.trim() || undefined,
    level: level === 'all' ? undefined : level,
    page,
    limit: PAGE_LIMIT,
  })
  const { data: planets = [] } = useAdminPlanets()
  const deleteAttempt = useDeleteAdminAttempt()
  const { confirm, notifySuccess, notifyError } = useAdminFeedback()

  const handleDelete = async (id: string, examTitle: string) => {
    const ok = await confirm({
      title: `Xóa vĩnh viễn lượt làm bài "${examTitle}"?`,
      description: 'Thao tác này không thể hoàn tác. Dữ liệu bài nộp Writing/Speaking gắn kèm lượt thi này cũng sẽ bị xóa.',
      detail: `Mã lượt thi: ${id}`,
      confirmLabel: 'Xóa vĩnh viễn',
      variant: 'danger',
    })
    if (!ok) return
    setActionError(null)
    setActionNotice(null)
    try {
      const res = await deleteAttempt.mutateAsync(id)
      setActionNotice(res.message)
      notifySuccess('Đã xóa lượt làm bài', res.message)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Xóa lượt làm bài thất bại.'
      setActionError(msg)
      notifyError('Xóa lượt làm bài thất bại', msg)
    }
  }

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT))

  const handleExportCsv = () => {
    downloadCsvFile(
      `lich-su-lam-bai-trang-${page}.csv`,
      [
        'ID',
        'Học viên',
        'Username',
        'Đề thi',
        'Cấp độ',
        'Điểm',
        'Tổng điểm',
        'Trắc nghiệm đúng',
        'Tổng câu trắc nghiệm',
        'Writing',
        'Speaking',
        'Thời lượng (giây)',
        'Thời gian nộp',
      ],
      items.map((a) => [
        a.id,
        a.user?.fullName || a.user?.username || '',
        a.user?.username ?? '',
        a.examTitle,
        a.levelSlug,
        a.score,
        a.total,
        a.correctCount,
        a.totalQuestions,
        a._count?.writingSubmissions ?? 0,
        a._count?.speakingSubmissions ?? 0,
        a.timeSpentSec,
        a.createdAt,
      ]),
    )
  }

  return (
    <>
      <AdminPageHeader
        title="Lịch sử làm bài (Exam Attempts)"
        description="Theo dõi toàn bộ lượt nộp bài thi của học viên, điểm số trắc nghiệm và phần tự luận đính kèm."
        breadcrumbs={[{ label: 'Trang chủ', href: ROUTES.HOME }, { label: 'Lịch sử làm bài' }]}
        actions={
          <button
            type="button"
            disabled={items.length === 0}
            onClick={handleExportCsv}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="size-3.5" aria-hidden="true" />
            Xuất CSV
          </button>
        }
      />

      {(error || actionError) && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {actionError ?? (error instanceof Error ? error.message : 'Không tải được lịch sử làm bài.')}
        </div>
      )}

      {actionNotice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {actionNotice}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200 bg-slate-50 px-4 py-3">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Tìm học viên hoặc tên đề..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-500"
            />
          </div>

          <select
            aria-label="Lọc cấp độ"
            value={level}
            onChange={(e) => {
              setLevel(e.target.value)
              setPage(1)
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
          >
            <option value="all">Mọi hành tinh</option>
            {planets.map((p) => (
              <option key={p.id} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Đang tải lượt làm bài...
          </div>
        ) : items.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500">Chưa có bài làm nào.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wider text-slate-600 uppercase">
                  <th className="px-4 py-3">Học viên</th>
                  <th className="px-4 py-3">Đề thi</th>
                  <th className="px-4 py-3">Điểm / Tổng</th>
                  <th className="px-4 py-3">Đúng / Câu</th>
                  <th className="px-4 py-3">Tự luận kèm</th>
                  <th className="px-4 py-3">Thời lượng</th>
                  <th className="px-4 py-3">Thời gian nộp</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {a.user?.fullName || a.user?.username || `User #${a.userId}`}
                      </p>
                      <p className="text-xs text-slate-500">@{a.user?.username ?? a.userId}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{a.examTitle}</p>
                      {a.levelSlug && (
                        <p className="text-xs text-slate-500 uppercase">{a.levelSlug}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold text-blue-700">
                      {a.score}/{a.total}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {a.correctCount}/{a.totalQuestions}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {a._count?.writingSubmissions ?? 0} Writing ·{' '}
                      {a._count?.speakingSubmissions ?? 0} Speaking
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDuration(a.timeSpentSec)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(a.createdAt).toLocaleString('vi-VN', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailId(a.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          Chi tiết
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            disabled={deleteAttempt.isPending}
                            onClick={() => void handleDelete(a.id, a.examTitle)}
                            aria-label={`Xóa lượt làm ${a.id}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <span>
            Tổng {total} lượt làm bài · Trang {page}/{totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
              Trước
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Sau
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <AttemptDetailDialog attemptId={detailId} onClose={() => setDetailId(null)} />
    </>
  )
}
