'use client'

import { Award, FileCheck2, KeyRound, Loader2, X } from 'lucide-react'
import { useState, type ReactElement } from 'react'

import {
  useAdjustAdminUserPoints,
  useAdminUserDetail,
  useResetAdminUserPassword,
} from '@/hooks/admin'

export interface UserDetailDialogProps {
  userId: number | null
  onClose: () => void
}

export function UserDetailDialog({ userId, onClose }: UserDetailDialogProps): ReactElement | null {
  const { data, isLoading, error } = useAdminUserDetail(userId)
  const resetPassword = useResetAdminUserPassword()
  const adjustPoints = useAdjustAdminUserPoints()

  const [newPassword, setNewPassword] = useState('')
  const [pointsDelta, setPointsDelta] = useState('')
  const [pointsReason, setPointsReason] = useState('')
  const [actionNotice, setActionNotice] = useState<string | null>(null)
  const [actionErr, setActionErr] = useState<string | null>(null)

  if (!userId) return null

  const handleResetPw = async () => {
    if (newPassword.length < 8) {
      setActionErr('Mật khẩu mới tối thiểu 8 ký tự.')
      return
    }
    setActionErr(null)
    setActionNotice(null)
    try {
      const res = await resetPassword.mutateAsync({ id: userId, newPassword })
      setNewPassword('')
      setActionNotice(res.message)
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Đặt lại mật khẩu thất bại.')
    }
  }

  const handleAdjustPoints = async () => {
    const parsedDelta = Number.parseInt(pointsDelta, 10)
    if (!Number.isFinite(parsedDelta) || parsedDelta === 0) {
      setActionErr('Số điểm điều chỉnh phải là số nguyên khác 0.')
      return
    }
    if (!pointsReason.trim()) {
      setActionErr('Vui lòng nhập lý do điều chỉnh điểm.')
      return
    }
    setActionErr(null)
    setActionNotice(null)
    try {
      const res = await adjustPoints.mutateAsync({
        id: userId,
        input: { delta: parsedDelta, reason: pointsReason.trim() },
      })
      setPointsDelta('')
      setPointsReason('')
      setActionNotice(`Đã cập nhật điểm! Tổng điểm hiện tại: ${res.totalPoints}.`)
    } catch (err) {
      setActionErr(err instanceof Error ? err.message : 'Cập nhật điểm thất bại.')
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hồ sơ người dùng"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-800/40 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-lg font-semibold text-slate-900">Hồ sơ người dùng #{userId}</h2>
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
            Đang tải chi tiết tài khoản...
          </div>
        ) : error || !data ? (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error instanceof Error ? error.message : 'Không tải được hồ sơ.'}
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Tên hiển thị / Username</p>
                <p className="font-semibold text-slate-900">
                  {data.fullName || data.username} (@{data.username})
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="text-sm text-slate-800">{data.email || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Vai trò & Trạng thái</p>
                <p className="text-sm font-semibold text-slate-900">
                  {data.role} · {data.isBanned ? 'Đã khóa' : 'Đang hoạt động'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Tổng điểm tích lũy</p>
                <p className="inline-flex items-center gap-1 text-sm font-semibold text-amber-700">
                  <Award className="size-4" aria-hidden="true" />
                  {data.totalPoints} điểm
                </p>
              </div>
            </div>

            {actionErr && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {actionErr}
              </div>
            )}
            {actionNotice && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                {actionNotice}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <KeyRound className="size-3.5 text-indigo-600" aria-hidden="true" />
                  Đặt lại mật khẩu (thu hồi phiên cũ)
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mật khẩu mới (>= 8 ký tự)"
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                  <button
                    type="button"
                    disabled={resetPassword.isPending}
                    onClick={() => void handleResetPw()}
                    className="cursor-pointer rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                  >
                    Cấp lại
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <Award className="size-3.5 text-amber-600" aria-hidden="true" />
                  Cộng / Trừ điểm thủ công
                </p>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={pointsDelta}
                    onChange={(e) => setPointsDelta(e.target.value)}
                    placeholder="+/- điểm"
                    className="w-24 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                  <input
                    type="text"
                    value={pointsReason}
                    onChange={(e) => setPointsReason(e.target.value)}
                    placeholder="Lý do (VD: Thưởng lớp A)"
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900"
                  />
                  <button
                    type="button"
                    disabled={adjustPoints.isPending}
                    onClick={() => void handleAdjustPoints()}
                    className="bg-admin-primary hover:bg-admin-primary-hover cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    Lưu
                  </button>
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <FileCheck2 className="size-4 text-blue-600" aria-hidden="true" />
                Lượt làm bài gần đây ({data._count?.examAttempts ?? 0})
              </h3>
              {data.recentAttempts.length === 0 ? (
                <p className="text-xs text-slate-500">Chưa có bài làm nào.</p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {data.recentAttempts.map((a) => (
                    <div key={a.id} className="flex items-center justify-between px-3 py-2 text-xs">
                      <div>
                        <p className="font-medium text-slate-900">{a.examTitle}</p>
                        <p className="text-slate-500">
                          {a.levelSlug.toUpperCase()} ·{' '}
                          {new Date(a.createdAt).toLocaleString('vi-VN')}
                        </p>
                      </div>
                      <span className="font-semibold text-blue-700">
                        {a.score}/{a.total}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-900">
                Nhật ký điểm gần đây ({data._count?.pointLogs ?? 0})
              </h3>
              {data.recentPoints.length === 0 ? (
                <p className="text-xs text-slate-500">Chưa có nhật ký điểm nào.</p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {data.recentPoints.map((pt) => (
                    <div
                      key={pt.id}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-slate-700">
                        {pt.source} {pt.refId ? `(${pt.refId.slice(0, 12)})` : ''}
                      </span>
                      <span
                        className={
                          pt.points >= 0
                            ? 'font-semibold text-emerald-700'
                            : 'font-semibold text-rose-700'
                        }
                      >
                        {pt.points >= 0 ? `+${pt.points}` : pt.points}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
