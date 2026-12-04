'use client'

import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileUp,
  Loader2,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { useRef, useState, type ChangeEvent, type ReactElement } from 'react'

import { AdminPageHeader } from '@/components/admin/shell'
import { ROUTES } from '@/constants'
import { useAdminAuditLogs, useImportAdminBackup } from '@/hooks/admin'
import { exportAdminBackup } from '@/lib/api/admin/stats'
import { downloadTextFile } from '@/lib/csv-import'
import { useDebouncedValue } from '@/lib/use-debounced-value'
import type { AdminBackupBundle } from '@/schemas/admin-stats'

const PAGE_LIMIT = 25

export function AuditLogsAdminView(): ReactElement {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 300)
  const [actionFilter, setActionFilter] = useState('')
  const [page, setPage] = useState(1)

  const [backupLoading, setBackupLoading] = useState(false)
  const [backupNotice, setBackupNotice] = useState<string | null>(null)
  const [backupError, setBackupError] = useState<string | null>(null)
  const importFileRef = useRef<HTMLInputElement | null>(null)

  const { data, isLoading, error } = useAdminAuditLogs({
    q: debouncedSearch.trim() || undefined,
    action: actionFilter.trim() || undefined,
    page,
    limit: PAGE_LIMIT,
  })
  const importBackup = useImportAdminBackup()

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT))

  const handleExportBackup = async () => {
    setBackupLoading(true)
    setBackupError(null)
    setBackupNotice(null)
    try {
      const bundle = await exportAdminBackup()
      const stamp = new Date().toISOString().slice(0, 10)
      downloadTextFile(
        `luyenthiao-backup-${stamp}.json`,
        JSON.stringify(bundle, null, 2),
        'application/json;charset=utf-8',
      )
      setBackupNotice(
        `Đã xuất gói sao lưu (${bundle.planets.length} hành tinh, ${bundle.tasks.length} nhiệm vụ, ${bundle.grammarTopics.length} chủ điểm ngữ pháp + cấu hình site).`,
      )
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'Xuất sao lưu thất bại.')
    } finally {
      setBackupLoading(false)
    }
  }

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBackupError(null)
    setBackupNotice(null)
    try {
      const raw = JSON.parse(await file.text()) as Partial<AdminBackupBundle>
      const countSummary = [
        raw.siteConfig ? 'SiteConfig' : null,
        Array.isArray(raw.planets) ? `${raw.planets.length} hành tinh` : null,
        Array.isArray(raw.tasks) ? `${raw.tasks.length} nhiệm vụ` : null,
        Array.isArray(raw.grammarTopics) ? `${raw.grammarTopics.length} ngữ pháp` : null,
      ]
        .filter(Boolean)
        .join(', ')

      if (!countSummary) {
        setBackupError('File sao lưu không chứa mục hợp lệ (siteConfig, planets, tasks, grammarTopics).')
        return
      }
      if (!window.confirm(`Khôi phục từ sao lưu gồm: ${countSummary}? Dữ liệu hiện tại sẽ được cập nhật theo bản sao lưu.`)) {
        return
      }
      const res = await importBackup.mutateAsync(raw)
      setBackupNotice(`Đã khôi phục thành công: ${res.restoredSections.join(', ')}.`)
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'File sao lưu JSON không hợp lệ.')
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Nhật ký Quản trị & Sao lưu Hệ thống"
        description="Theo dõi vết thao tác của Admin/Giáo viên (Audit Log) và xuất/khôi phục gói cấu hình toàn website."
        breadcrumbs={[{ label: 'Trang chủ', href: ROUTES.HOME }, { label: 'Nhật ký & Sao lưu' }]}
      />

      {/* Backup & Restore Card */}
      <section className="mb-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="size-4 text-emerald-600" aria-hidden="true" />
              Sao lưu & Khôi phục Cấu hình Hệ thống (JSON Bundle)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Đóng gói Cấu hình SiteConfig, danh sách Hành tinh, Nhiệm vụ và Kho Ngữ pháp thành 1 file JSON duy nhất để lưu trữ hoặc khôi phục nhanh.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={importFileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => void handleImportFile(e)}
            />
            <button
              type="button"
              disabled={backupLoading}
              onClick={() => void handleExportBackup()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
            >
              {backupLoading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )}
              Tải bản sao lưu (.json)
            </button>
            <button
              type="button"
              disabled={importBackup.isPending}
              onClick={() => importFileRef.current?.click()}
              className="bg-admin-primary hover:bg-admin-primary-hover inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {importBackup.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <FileUp className="size-3.5" />
              )}
              Khôi phục từ JSON
            </button>
          </div>
        </div>

        {backupError && (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {backupError}
          </div>
        )}
        {backupNotice && (
          <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            {backupNotice}
          </div>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error instanceof Error ? error.message : 'Không tải được nhật ký audit log.'}
        </div>
      )}

      {/* Audit Logs Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200 bg-slate-50 px-4 py-3">
          <div className="relative min-w-[220px] flex-1">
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
              placeholder="Tìm người thao tác, hành động hoặc nội dung tóm tắt..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-500"
            />
          </div>
          <select
            aria-label="Lọc loại hành động"
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value)
              setPage(1)
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
          >
            <option value="">Tất cả thao tác</option>
            <option value="siteConfig.save">siteConfig.save</option>
            <option value="exam.create">exam.create</option>
            <option value="exam.update">exam.update</option>
            <option value="exam.setStatus">exam.setStatus</option>
            <option value="exam.delete">exam.delete</option>
            <option value="user.create">user.create</option>
            <option value="user.update">user.update</option>
            <option value="user.resetPassword">user.resetPassword</option>
            <option value="user.adjustPoints">user.adjustPoints</option>
            <option value="writing.grade">writing.grade</option>
            <option value="speaking.grade">speaking.grade</option>
            <option value="attempt.delete">attempt.delete</option>
            <option value="challengeRoom.forceClose">challengeRoom.forceClose</option>
            <option value="backup.import">backup.import</option>
          </select>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Đang tải nhật ký quản trị...
          </div>
        ) : items.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500">
            Chưa có bản ghi nhật ký nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wider text-slate-600 uppercase">
                  <th className="px-4 py-3">Thời gian</th>
                  <th className="px-4 py-3">Người thực hiện</th>
                  <th className="px-4 py-3">Hành động</th>
                  <th className="px-4 py-3">Đối tượng</th>
                  <th className="px-4 py-3">Nội dung chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-slate-500">
                      {new Date(log.createdAt).toLocaleString('vi-VN', {
                        dateStyle: 'short',
                        timeStyle: 'medium',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-900">
                        @{log.actorUsername || 'system'}
                      </span>
                      {log.actorRole && (
                        <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {log.actorRole}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {log.targetType}
                      {log.targetId ? `#${log.targetId}` : ''}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-800">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <span>
            Tổng {total} bản ghi · Trang {page}/{totalPages}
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
    </>
  )
}
