'use client'

import { ChevronDown, ChevronUp, History, Loader2, RotateCcw, X } from 'lucide-react'
import { useState, type ReactElement } from 'react'

import { useAdminFeedback } from './admin-feedback-provider'

import { useAdminSnapshots, useRollbackAdminSnapshot } from '@/hooks/admin'
import type { AdminSnapshot } from '@/schemas/admin-stats'

export interface SnapshotHistoryDialogProps {
  open: boolean
  onClose: () => void
  targetType: 'siteConfig' | 'exam'
  targetId: string
  title: string
  onRolledBack?: () => void
}

export function SnapshotHistoryDialog(props: SnapshotHistoryDialogProps): ReactElement | null {
  if (!props.open) return null
  return <SnapshotHistoryDialogBody {...props} />
}

function SnapshotHistoryDialogBody({
  open,
  onClose,
  targetType,
  targetId,
  title,
  onRolledBack,
}: SnapshotHistoryDialogProps): ReactElement {
  const { confirm, notifySuccess, notifyError } = useAdminFeedback()
  const { data: snapshots = [], isLoading, error, refetch } = useAdminSnapshots(
    targetType,
    targetId,
    open,
  )
  const rollbackMutation = useRollbackAdminSnapshot()
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const handleRollback = async (snap: AdminSnapshot) => {
    const ok = await confirm({
      title: `Hoàn tác về phiên bản #${snap.id}?`,
      description: `Hệ thống sẽ khôi phục dữ liệu đã lưu lúc ${new Date(snap.createdAt).toLocaleString('vi-VN')}.`,
      detail:
        'Phiên bản hiện tại sẽ tự động được chụp lại thành 1 bản lưu dự phòng trước khi hoàn tác để tránh mất dữ liệu.',
      confirmLabel: 'Hoàn tác ngay',
      variant: 'warning',
    })
    if (!ok) return

    try {
      const res = await rollbackMutation.mutateAsync(snap.id)
      notifySuccess('Đã hoàn tác phiên bản', res.message)
      onRolledBack?.()
      onClose()
    } catch (err) {
      notifyError(
        'Hoàn tác thất bại',
        err instanceof Error ? err.message : 'Không thể khôi phục phiên bản này.',
      )
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-800/45 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="size-4.5 text-indigo-600" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void refetch()}
              className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Làm mới
            </button>
            <button
              type="button"
              aria-label="Đóng"
              onClick={onClose}
              className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {Boolean(error) && (
            <div
              role="alert"
              className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {error instanceof Error ? error.message : 'Không tải được lịch sử phiên bản.'}
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Đang tải các bản lưu tự động...
            </div>
          ) : snapshots.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">
              Chưa có bản lưu lịch sử nào. Mỗi lần bấm Lưu, hệ thống sẽ tự động chụp lại bản trước
              đó (tối đa 12 phiên bản gần nhất).
            </div>
          ) : (
            <div className="space-y-3">
              {snapshots.map((snap) => {
                const isExpanded = expandedId === snap.id
                return (
                  <div
                    key={snap.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          #{snap.id} · {snap.label || 'Bản lưu tự động'}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {new Date(snap.createdAt).toLocaleString('vi-VN', {
                            dateStyle: 'short',
                            timeStyle: 'medium',
                          })}
                          {snap.actorUsername ? ` · @${snap.actorUsername}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : snap.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="size-3.5" aria-hidden="true" />
                              Ẩn JSON
                            </>
                          ) : (
                            <>
                              <ChevronDown className="size-3.5" aria-hidden="true" />
                              Xem JSON
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={rollbackMutation.isPending}
                          onClick={() => void handleRollback(snap)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                        >
                          <RotateCcw className="size-3.5" aria-hidden="true" />
                          Hoàn tác
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <pre className="mt-3 max-h-64 overflow-auto rounded-lg border border-slate-200 bg-white p-3 font-mono text-[11px] leading-relaxed text-slate-700">
                        {JSON.stringify(snap.data, null, 2)}
                      </pre>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
