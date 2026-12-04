'use client'

import { ExternalLink, Eye, FileText, Loader2, Mic, PenLine, X } from 'lucide-react'
import Link from 'next/link'
import type { ReactElement } from 'react'

import { ROUTES } from '@/constants'
import { useAdminAttemptDetail } from '@/hooks/admin'

function renderReadableAnswers(raw: unknown): Array<[string, string]> {
  if (!raw || typeof raw !== 'object') return []
  const dataObj = raw as Record<string, unknown>
  const answers =
    dataObj.answers && typeof dataObj.answers === 'object'
      ? (dataObj.answers as Record<string, unknown>)
      : dataObj
  const entries: Array<[string, string]> = []
  for (const [k, v] of Object.entries(answers)) {
    if (k === 'writes' || k === 'speaks' || k === 'clientAttemptId') continue
    if (v && typeof v === 'object') {
      entries.push([k, JSON.stringify(v)])
    } else {
      entries.push([k, String(v ?? '')])
    }
  }
  return entries.slice(0, 80)
}

export function AttemptDetailDialog({
  attemptId,
  onClose,
}: {
  attemptId: string | null
  onClose: () => void
}): ReactElement | null {
  const { data, isLoading, error } = useAdminAttemptDetail(attemptId)

  if (!attemptId) return null

  const answerRows = data ? renderReadableAnswers(data.data) : []

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết bài làm"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-800/45 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Eye className="size-5 text-blue-600" aria-hidden="true" />
            Chi tiết lượt làm bài
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Đang tải chi tiết bài làm...
          </div>
        ) : error || !data ? (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error instanceof Error ? error.message : 'Không tải được chi tiết lượt làm bài.'}
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">Học viên</p>
                <p className="font-semibold text-slate-900">
                  {data.user?.fullName || data.user?.username || `User #${data.userId}`}
                </p>
                <p className="text-xs text-slate-500">@{data.user?.username ?? data.userId}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Đề thi</p>
                <p className="font-semibold text-slate-900">{data.examTitle}</p>
                <p className="text-xs text-slate-500 uppercase">{data.levelSlug || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Điểm tổng / Trắc nghiệm</p>
                <p className="font-bold text-blue-700">
                  {data.score}/{data.total} ({data.correctCount}/{data.totalQuestions} câu đúng)
                </p>
                <p className="text-xs text-slate-500">
                  {Math.floor(data.timeSpentSec / 60)}p {data.timeSpentSec % 60}s ·{' '}
                  {new Date(data.createdAt).toLocaleString('vi-VN')}
                </p>
              </div>
            </div>

            {(data.writingSubmissions.length > 0 || data.speakingSubmissions.length > 0) && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {data.writingSubmissions.map((w) => (
                  <Link
                    key={w.id}
                    href={ROUTES.ADMIN_GRADING_WRITING.replace('[id]', w.id)}
                    className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs hover:bg-amber-50"
                  >
                    <div>
                      <p className="flex items-center gap-1.5 font-bold text-amber-900">
                        <PenLine className="size-3.5" />
                        Bài Viết ({w.wordCount} từ)
                      </p>
                      <p className="text-slate-600">
                        Trạng thái: {w.status} · Điểm: {w.score ?? 'Chưa chấm'}
                      </p>
                    </div>
                    <ExternalLink className="size-4 text-amber-700" />
                  </Link>
                ))}
                {data.speakingSubmissions.map((s) => (
                  <Link
                    key={s.id}
                    href={ROUTES.ADMIN_GRADING_SPEAKING.replace('[id]', s.id)}
                    className="flex items-center justify-between rounded-xl border border-purple-200 bg-purple-50/60 p-3 text-xs hover:bg-purple-50"
                  >
                    <div>
                      <p className="flex items-center gap-1.5 font-bold text-purple-900">
                        <Mic className="size-3.5" />
                        Bài Nói
                      </p>
                      <p className="text-slate-600">
                        Trạng thái: {s.status} · Điểm: {s.totalScore ?? s.autoScore ?? 'Chưa chấm'}
                      </p>
                    </div>
                    <ExternalLink className="size-4 text-purple-700" />
                  </Link>
                ))}
              </div>
            )}

            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <FileText className="size-4 text-slate-600" aria-hidden="true" />
                Chi tiết đáp án học viên đã chọn ({answerRows.length} mục)
              </h3>
              {answerRows.length === 0 ? (
                <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                  Không có dữ liệu đáp án trắc nghiệm được lưu kèm lượt làm này.
                </p>
              ) : (
                <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2">Phần / Mã câu hỏi</th>
                        <th className="px-3 py-2">Câu trả lời của học viên</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {answerRows.map(([k, val]) => (
                        <tr key={k}>
                          <td className="px-3 py-2 font-mono text-[11px] font-medium text-slate-700">
                            {k}
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] break-all text-slate-900">
                            {val}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
