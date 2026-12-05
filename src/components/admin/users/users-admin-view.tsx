'use client'

import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileUp,
  Loader2,
  Lock,
  Search,
  Unlock,
  UserPlus,
} from 'lucide-react'
import { useState, type ReactElement } from 'react'

import { UserDetailDialog } from './user-detail-dialog'
import { BulkCreateUsersDialog, CreateUserDialog } from './user-ops-dialogs'

import { useAdminFeedback } from '@/components/admin/common/admin-feedback-provider'
import { AdminPageHeader } from '@/components/admin/shell'
import { ROUTES } from '@/constants'
import {
  useAdminSchools,
  useAdminUsers,
  useBulkActionAdminUsers,
  useUpdateAdminUser,
} from '@/hooks/admin'
import { downloadCsvFile } from '@/lib/csv-export'
import { useDebouncedValue } from '@/lib/use-debounced-value'
import { cn } from '@/lib/utils'
import type { AdminUserRow } from '@/schemas/admin-users'
import { useAuthStore } from '@/store/auth-store'

const PAGE_LIMIT = 20

export function UsersAdminView(): ReactElement {
  const currentUserId = useAuthStore((s) => s.user?.id)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 300)
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'USER' | 'TEACHER' | 'ADMIN'>('ALL')
  const [schoolFilter, setSchoolFilter] = useState('')
  const [bannedFilter, setBannedFilter] = useState<'all' | 'true' | 'false'>('all')
  const [page, setPage] = useState(1)

  const [detailUserId, setDetailUserId] = useState<number | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [bulkCreateOpen, setBulkCreateOpen] = useState(false)
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [bulkSchoolId, setBulkSchoolId] = useState('')
  const [actionNotice, setActionNotice] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const { data, isLoading, error } = useAdminUsers({
    q: debouncedSearch.trim() || undefined,
    role: roleFilter === 'ALL' ? undefined : roleFilter,
    schoolId: schoolFilter ? Number.parseInt(schoolFilter, 10) : undefined,
    isBanned: bannedFilter === 'all' ? undefined : bannedFilter === 'true',
    page,
    limit: PAGE_LIMIT,
  })
  const { data: schools = [] } = useAdminSchools()
  const updateUser = useUpdateAdminUser()
  const bulkAction = useBulkActionAdminUsers()
  const { confirm, notifySuccess, notifyError } = useAdminFeedback()

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT))

  const handleRoleChange = async (user: AdminUserRow, nextRole: 'USER' | 'TEACHER' | 'ADMIN') => {
    if (nextRole === user.role) return
    const ok = await confirm({
      title: `Đổi vai trò của "${user.username}" sang ${nextRole}?`,
      description: 'Phiên đăng nhập hiện tại của tài khoản này sẽ bị thu hồi ngay lập tức.',
      confirmLabel: `Đổi sang ${nextRole}`,
      variant: 'warning',
    })
    if (!ok) return
    setActionError(null)
    try {
      await updateUser.mutateAsync({ id: user.id, input: { role: nextRole } })
      notifySuccess('Đã cập nhật vai trò', `@${user.username} → ${nextRole}`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không đổi được vai trò.'
      setActionError(msg)
      notifyError('Đổi vai trò thất bại', msg)
    }
  }

  const handleSchoolChange = async (user: AdminUserRow, nextSchoolStr: string) => {
    const nextSchoolId = nextSchoolStr ? Number.parseInt(nextSchoolStr, 10) : null
    setActionError(null)
    try {
      await updateUser.mutateAsync({ id: user.id, input: { schoolId: nextSchoolId } })
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không cập nhật được trường.')
    }
  }

  const handleToggleBan = async (user: AdminUserRow) => {
    const nextBanned = !user.isBanned
    const ok = await confirm({
      title: nextBanned ? `Khóa tài khoản "${user.username}"?` : `Mở khóa tài khoản "${user.username}"?`,
      description: nextBanned
        ? 'Người dùng sẽ bị đăng xuất khỏi mọi thiết bị ngay lập tức và không thể đăng nhập.'
        : 'Tài khoản sẽ được khôi phục quyền truy cập vào hệ thống.',
      confirmLabel: nextBanned ? 'Khóa tài khoản' : 'Mở khóa',
      variant: nextBanned ? 'danger' : 'primary',
    })
    if (!ok) return
    setActionError(null)
    try {
      await updateUser.mutateAsync({ id: user.id, input: { isBanned: nextBanned } })
      notifySuccess(
        nextBanned ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản',
        `@${user.username}`,
      )
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không cập nhật được trạng thái khóa.'
      setActionError(msg)
      notifyError('Cập nhật trạng thái thất bại', msg)
    }
  }

  const selectableIds = items.map((u) => u.id)
  const selectedOnPageCount = selectableIds.filter((id) => selectedIds.includes(id)).length
  const allOnPageSelected = selectableIds.length > 0 && selectedOnPageCount === selectableIds.length

  const toggleSelectAllPage = () => {
    if (allOnPageSelected) {
      setSelectedIds((prev) => prev.filter((id) => !selectableIds.includes(id)))
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...selectableIds])])
    }
  }

  const toggleSelectRow = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const runBulkAction = async (action: 'ban' | 'unban' | 'assignSchool') => {
    if (selectedIds.length === 0) return
    if (action === 'ban') {
      const ok = await confirm({
        title: `Khóa hàng loạt ${selectedIds.length} tài khoản?`,
        description: 'Tất cả tài khoản được chọn (trừ tài khoản hiện tại của bạn) sẽ bị khóa và đăng xuất ngay.',
        confirmLabel: `Khóa ${selectedIds.length} tài khoản`,
        variant: 'danger',
      })
      if (!ok) return
    }
    setActionError(null)
    setActionNotice(null)
    try {
      const res = await bulkAction.mutateAsync({
        ids: selectedIds,
        action,
        ...(action === 'assignSchool'
          ? { schoolId: bulkSchoolId ? Number.parseInt(bulkSchoolId, 10) : null }
          : {}),
      })
      const msg = `Đã cập nhật ${res.updatedCount} tài khoản.`
      setActionNotice(msg)
      notifySuccess('Thao tác hàng loạt hoàn tất', msg)
      setSelectedIds([])
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Thao tác hàng loạt thất bại.'
      setActionError(msg)
      notifyError('Thao tác hàng loạt thất bại', msg)
    }
  }

  const handleExportCsv = () => {
    downloadCsvFile(
      `nguoi-dung-trang-${page}.csv`,
      [
        'ID',
        'Username',
        'Họ tên',
        'Email',
        'Vai trò',
        'Trường',
        'Trạng thái',
        'Số bài thi',
        'Số log điểm',
        'Ngày tạo',
      ],
      items.map((u) => [
        u.id,
        u.username,
        u.fullName,
        u.email,
        u.role,
        u.school?.name ?? '',
        u.isBanned ? 'Đã khóa' : 'Hoạt động',
        u._count?.examAttempts ?? 0,
        u._count?.pointLogs ?? 0,
        u.createdAt,
      ]),
    )
  }

  return (
    <>
      <AdminPageHeader
        title="Quản lý Người dùng"
        description="Tra cứu tài khoản, cấp tài khoản mới/hàng loạt, phân quyền USER/TEACHER/ADMIN, điều chỉnh điểm và khóa/mở tài khoản."
        breadcrumbs={[{ label: 'Trang chủ', href: ROUTES.HOME }, { label: 'Người dùng' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBulkCreateOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
            >
              <FileUp className="size-3.5" aria-hidden="true" />
              Import học viên
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="bg-admin-primary hover:bg-admin-primary-hover inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white shadow-xs transition"
            >
              <UserPlus className="size-3.5" aria-hidden="true" />
              Tạo tài khoản
            </button>
            <button
              type="button"
              disabled={items.length === 0}
              onClick={handleExportCsv}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="size-3.5" aria-hidden="true" />
              Xuất CSV
            </button>
          </div>
        }
      />

      {actionNotice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {actionNotice}
        </div>
      )}

      {(error || actionError) && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {actionError ?? (error instanceof Error ? error.message : 'Không tải được người dùng.')}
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
              placeholder="Tìm tên, username hoặc email..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-500"
            />
          </div>

          <select
            aria-label="Lọc vai trò"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as 'ALL' | 'USER' | 'TEACHER' | 'ADMIN')
              setPage(1)
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
          >
            <option value="ALL">Mọi vai trò</option>
            <option value="USER">USER</option>
            <option value="TEACHER">TEACHER</option>
            <option value="ADMIN">ADMIN</option>
          </select>

          <select
            aria-label="Lọc trường học"
            value={schoolFilter}
            onChange={(e) => {
              setSchoolFilter(e.target.value)
              setPage(1)
            }}
            className="max-w-52 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
          >
            <option value="">Mọi trường</option>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc trạng thái khóa"
            value={bannedFilter}
            onChange={(e) => {
              setBannedFilter(e.target.value as 'all' | 'true' | 'false')
              setPage(1)
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="false">Hoạt động</option>
            <option value="true">Đã khóa</option>
          </select>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs">
            <span className="font-semibold text-indigo-900">
              Đang chọn {selectedIds.length} tài khoản
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bulkSchoolId}
                onChange={(e) => setBulkSchoolId(e.target.value)}
                aria-label="Chọn trường để gán hàng loạt"
                className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs text-slate-800"
              >
                <option value="">— Bỏ gán trường —</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={bulkAction.isPending}
                onClick={() => void runBulkAction('assignSchool')}
                className="cursor-pointer rounded-lg border border-indigo-300 bg-white px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                Gán trường
              </button>
              <button
                type="button"
                disabled={bulkAction.isPending}
                onClick={() => void runBulkAction('ban')}
                className="cursor-pointer rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-100"
              >
                Khóa hàng loạt
              </button>
              <button
                type="button"
                disabled={bulkAction.isPending}
                onClick={() => void runBulkAction('unban')}
                className="cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                Mở khóa hàng loạt
              </button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Đang tải danh sách người dùng...
          </div>
        ) : items.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500">Không có người dùng nào.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wider text-slate-600 uppercase">
                  <th className="w-10 px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả trang này"
                      checked={allOnPageSelected}
                      onChange={toggleSelectAllPage}
                      className="size-4 rounded border-slate-300"
                    />
                  </th>
                  <th className="px-4 py-3">Tài khoản</th>
                  <th className="px-4 py-3">Vai trò</th>
                  <th className="px-4 py-3">Trường học</th>
                  <th className="px-4 py-3">Hoạt động</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((u) => {
                  const isSelf = currentUserId === u.id
                  return (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="px-3 py-3 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Chọn ${u.username}`}
                          checked={selectedIds.includes(u.id)}
                          onChange={() => toggleSelectRow(u.id)}
                          className="size-4 rounded border-slate-300"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {u.fullName || u.username}
                          {isSelf && (
                            <span className="ml-1.5 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                              Bạn
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">
                          @{u.username} {u.email ? `· ${u.email}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Vai trò của ${u.username}`}
                          disabled={isSelf || updateUser.isPending}
                          value={u.role}
                          onChange={(e) =>
                            void handleRoleChange(
                              u,
                              e.target.value as 'USER' | 'TEACHER' | 'ADMIN',
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 disabled:bg-slate-100 disabled:text-slate-500"
                        >
                          <option value="USER">USER</option>
                          <option value="TEACHER">TEACHER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Trường của ${u.username}`}
                          disabled={updateUser.isPending}
                          value={u.schoolId ? String(u.schoolId) : ''}
                          onChange={(e) => void handleSchoolChange(u, e.target.value)}
                          className="max-w-48 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800"
                        >
                          <option value="">— Chưa gán —</option>
                          {schools.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {u._count?.examAttempts ?? 0} bài thi · {u._count?.pointLogs ?? 0} log điểm
                      </td>
                      <td className="px-4 py-3">
                        {u.isBanned ? (
                          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700">
                            Đã khóa
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                            Hoạt động
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailUserId(u.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="size-3.5" aria-hidden="true" />
                            Hồ sơ
                          </button>
                          <button
                            type="button"
                            disabled={isSelf || updateUser.isPending}
                            onClick={() => void handleToggleBan(u)}
                            aria-label={u.isBanned ? `Mở khóa ${u.username}` : `Khóa ${u.username}`}
                            className={cn(
                              'inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-45',
                              u.isBanned
                                ? 'border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50'
                                : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-50',
                            )}
                          >
                            {u.isBanned ? (
                              <>
                                <Unlock className="size-3.5" aria-hidden="true" />
                                Mở khóa
                              </>
                            ) : (
                              <>
                                <Lock className="size-3.5" aria-hidden="true" />
                                Khóa
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <span>
            Tổng {total} tài khoản · Trang {page}/{totalPages}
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

      <UserDetailDialog userId={detailUserId} onClose={() => setDetailUserId(null)} />

      <CreateUserDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        schools={schools}
        onCreated={(msg) => setActionNotice(msg)}
      />

      <BulkCreateUsersDialog
        open={bulkCreateOpen}
        onOpenChange={setBulkCreateOpen}
        schools={schools}
        onCompleted={(msg) => setActionNotice(msg)}
      />
    </>
  )
}
