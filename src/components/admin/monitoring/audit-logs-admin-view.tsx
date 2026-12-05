'use client'

import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileUp,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { useRef, useState, type ChangeEvent, type ReactElement } from 'react'

import { useAdminFeedback } from '@/components/admin/common/admin-feedback-provider'
import { SystemHealthPanel } from '@/components/admin/overview/admin-analytics-section'
import { AdminPageHeader } from '@/components/admin/shell'
import { ROUTES } from '@/constants'
import {
  useAdminAuditLogs,
  useAdminSystemHealth,
  useFlushAdminCache,
  useImportAdminBackup,
} from '@/hooks/admin'
import { exportAdminBackup } from '@/lib/api/admin/stats'
import { downloadTextFile } from '@/lib/csv-import'
import { useDebouncedValue } from '@/lib/use-debounced-value'
import type {
  AdminBackupBundle,
  AdminBackupSection,
  BackupSectionPreview,
  CacheFlushScope,
} from '@/schemas/admin-stats'

const PAGE_LIMIT = 25

const BACKUP_SECTION_META: ReadonlyArray<{ id: AdminBackupSection; label: string }> = [
  { id: 'siteConfig', label: 'Cấu hình SiteConfig' },
  { id: 'planets', label: 'Hành tinh' },
  { id: 'tasks', label: 'Nhiệm vụ' },
  { id: 'grammarTopics', label: 'Ngữ pháp' },
  { id: 'exams', label: 'Đề thi' },
  { id: 'questions', label: 'Kho câu hỏi' },
  { id: 'vocabWords', label: 'Từ vựng' },
  { id: 'schools', label: 'Trường học' },
]

const CACHE_SCOPE_BUTTONS: ReadonlyArray<{ scope: CacheFlushScope; label: string }> = [
  { scope: 'all', label: 'Toàn bộ Cache' },
  { scope: 'ranking', label: 'Bảng xếp hạng' },
  { scope: 'exams', label: 'Đề thi & Placement' },
  { scope: 'siteConfig', label: 'Cấu hình Site' },
  { scope: 'vocab', label: 'Từ vựng' },
  { scope: 'grammar', label: 'Ngữ pháp' },
  { scope: 'planets', label: 'Hành tinh' },
  { scope: 'tasks', label: 'Nhiệm vụ' },
]

const SECTION_LABEL_MAP: Record<string, string> = Object.fromEntries(
  BACKUP_SECTION_META.map((s) => [s.id, s.label]),
)

export function AuditLogsAdminView(): ReactElement {
  const { confirm, notifySuccess, notifyError, notifyWarning } = useAdminFeedback()

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 300)
  const [actionFilter, setActionFilter] = useState('')
  const [page, setPage] = useState(1)

  const [selectedSections, setSelectedSections] = useState<AdminBackupSection[]>(
    BACKUP_SECTION_META.map((s) => s.id),
  )
  const [backupLoading, setBackupLoading] = useState(false)
  const [backupNotice, setBackupNotice] = useState<string | null>(null)
  const [backupError, setBackupError] = useState<string | null>(null)
  const [dryRunDialog, setDryRunDialog] = useState<{
    filename: string
    bundle: Partial<AdminBackupBundle>
    preview: BackupSectionPreview[]
  } | null>(null)

  const importFileRef = useRef<HTMLInputElement | null>(null)

  const { data, isLoading, error } = useAdminAuditLogs({
    q: debouncedSearch.trim() || undefined,
    action: actionFilter.trim() || undefined,
    page,
    limit: PAGE_LIMIT,
  })
  const {
    data: systemHealth,
    isLoading: healthLoading,
    refetch: refetchHealth,
  } = useAdminSystemHealth(true)
  const importBackup = useImportAdminBackup()
  const flushCache = useFlushAdminCache()

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT))

  const toggleSection = (sec: AdminBackupSection) => {
    setSelectedSections((prev) =>
      prev.includes(sec) ? prev.filter((x) => x !== sec) : [...prev, sec],
    )
  }

  const handleExportBackup = async () => {
    if (selectedSections.length === 0) {
      notifyWarning('Chưa chọn mục sao lưu', 'Hãy chọn ít nhất 1 phần dữ liệu để xuất.')
      return
    }
    setBackupLoading(true)
    setBackupError(null)
    setBackupNotice(null)
    try {
      const bundle = await exportAdminBackup(selectedSections)
      const stamp = new Date().toISOString().slice(0, 10)
      downloadTextFile(
        `luyenthiao-backup-${stamp}.json`,
        JSON.stringify(bundle, null, 2),
        'application/json;charset=utf-8',
      )
      const summary = selectedSections
        .map((sec) => {
          if (sec === 'siteConfig') return 'SiteConfig'
          const arr = bundle[sec]
          return `${SECTION_LABEL_MAP[sec] ?? sec}: ${Array.isArray(arr) ? arr.length : 0}`
        })
        .join(', ')
      const msg = `Đã xuất gói sao lưu (${summary}).`
      setBackupNotice(msg)
      notifySuccess('Xuất sao lưu thành công', msg)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Xuất sao lưu thất bại.'
      setBackupError(msg)
      notifyError('Xuất sao lưu thất bại', msg)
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
      const dryRes = await importBackup.mutateAsync({ bundle: raw, dryRun: true })
      const preview = dryRes.preview ?? []
      if (preview.length === 0) {
        const msg =
          'File sao lưu không chứa phần dữ liệu hợp lệ (siteConfig, planets, tasks, grammarTopics, exams, questions, vocabWords, schools).'
        setBackupError(msg)
        notifyWarning('File sao lưu trống', msg)
        return
      }
      setDryRunDialog({ filename: file.name, bundle: raw, preview })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'File sao lưu JSON không hợp lệ.'
      setBackupError(msg)
      notifyError('Đọc file sao lưu thất bại', msg)
    }
  }

  const handleConfirmRestore = async () => {
    if (!dryRunDialog) return
    const totalRows = dryRunDialog.preview.reduce((sum, p) => sum + p.total, 0)
    const ok = await confirm({
      title: `Xác nhận ghi đè khôi phục từ "${dryRunDialog.filename}"?`,
      description: `Hệ thống sẽ khôi phục ${dryRunDialog.preview.length} nhóm dữ liệu (${totalRows} bản ghi) và tự động xóa cache Redis.`,
      detail: dryRunDialog.preview
        .map(
          (p) =>
            `• ${SECTION_LABEL_MAP[p.section] ?? p.section}: ${p.wouldCreate} tạo mới, ${p.wouldUpdate} cập nhật`,
        )
        .join('\n'),
      confirmLabel: 'Khôi phục dữ liệu',
      variant: 'danger',
      requireText: 'KHOI PHUC',
    })
    if (!ok) return

    setBackupError(null)
    setBackupNotice(null)
    try {
      const res = await importBackup.mutateAsync({
        bundle: dryRunDialog.bundle,
        dryRun: false,
      })
      const msg = `Đã khôi phục thành công: ${res.restoredSections
        .map((s) => SECTION_LABEL_MAP[s] ?? s)
        .join(', ')}.`
      setBackupNotice(msg)
      notifySuccess('Khôi phục dữ liệu thành công', msg)
      setDryRunDialog(null)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Khôi phục sao lưu thất bại.'
      setBackupError(msg)
      notifyError('Khôi phục sao lưu thất bại', msg)
    }
  }

  const handleFlushCache = async (scope: CacheFlushScope, label: string) => {
    const ok = await confirm({
      title: `Xóa Cache Redis — ${label}?`,
      description:
        'Các key cache thuộc phạm vi này sẽ bị xóa ngay lập tức. Yêu cầu tiếp theo sẽ tải dữ liệu mới nhất từ MySQL.',
      confirmLabel: 'Xóa cache ngay',
      variant: scope === 'all' ? 'warning' : 'primary',
    })
    if (!ok) return

    try {
      const res = await flushCache.mutateAsync(scope)
      notifySuccess(
        `Đã xóa cache "${label}"`,
        `Đã dọn ${res.clearedPatterns.length} nhóm khóa Redis.`,
      )
    } catch (err) {
      notifyError(
        'Xóa cache thất bại',
        err instanceof Error ? err.message : 'Không thể kết nối Redis.',
      )
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Nhật ký Quản trị, Hạ tầng & Sao lưu"
        description="Kiểm tra sức khỏe dịch vụ, xóa cache Redis theo nhóm, sao lưu trọn bộ có xem trước (Dry-Run) và truy vết mọi thao tác CMS."
        breadcrumbs={[{ label: 'Trang chủ', href: ROUTES.HOME }, { label: 'Nhật ký & Sao lưu' }]}
        actions={
          <button
            type="button"
            onClick={() => void refetchHealth()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Kiểm tra lại hạ tầng
          </button>
        }
      />

      {/* System Health Strip */}
      <div className="mb-5">
        <SystemHealthPanel health={systemHealth} isLoading={healthLoading} />
      </div>

      {/* Redis Cache Flush Tools */}
      <section className="mb-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Trash2 className="size-4 text-amber-600" aria-hidden="true" />
              Quản lý & Xóa Cache Redis theo nhóm
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Làm mới tức thì cache Bảng xếp hạng, Đề thi, SiteConfig, Từ vựng hoặc Ngữ pháp mà
              không cần khởi động lại server.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {CACHE_SCOPE_BUTTONS.map((btn) => (
            <button
              key={btn.scope}
              type="button"
              disabled={flushCache.isPending}
              onClick={() => void handleFlushCache(btn.scope, btn.label)}
              className={
                btn.scope === 'all'
                  ? 'cursor-pointer rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50'
                  : 'cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50'
              }
            >
              {btn.label}
            </button>
          ))}
        </div>
      </section>

      {/* Backup & Restore Card (8 sections + Dry-Run Preview) */}
      <section className="mb-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <ShieldCheck className="size-4 text-emerald-600" aria-hidden="true" />
              Sao lưu & Khôi phục Toàn hệ thống (JSON v2 + Xem trước Dry-Run)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Tick chọn các nhóm dữ liệu cần xuất ra file JSON. Khi tải file lên để khôi phục, hệ
              thống sẽ chạy <strong>Dry-Run</strong> đếm chính xác số bản ghi tạo mới / cập nhật
              trước khi ghi vào CSDL.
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
              disabled={backupLoading || selectedSections.length === 0}
              onClick={() => void handleExportBackup()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
            >
              {backupLoading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )}
              Xuất {selectedSections.length} nhóm (.json)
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
              Kiểm tra & Khôi phục JSON
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
          {BACKUP_SECTION_META.map((sec) => (
            <label
              key={sec.id}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              <input
                type="checkbox"
                checked={selectedSections.includes(sec.id)}
                onChange={() => toggleSection(sec.id)}
                className="size-3.5 rounded border-slate-300"
              />
              {sec.label}
            </label>
          ))}
          <button
            type="button"
            onClick={() => setSelectedSections(BACKUP_SECTION_META.map((s) => s.id))}
            className="ml-auto cursor-pointer text-xs font-medium text-blue-600 hover:underline"
          >
            Chọn tất cả
          </button>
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
            <option value="snapshot.rollback">snapshot.rollback</option>
            <option value="cache.flush">cache.flush</option>
            <option value="backup.import">backup.import</option>
            <option value="exam.create">exam.create</option>
            <option value="exam.update">exam.update</option>
            <option value="exam.setStatus">exam.setStatus</option>
            <option value="exam.delete">exam.delete</option>
            <option value="question.create">question.create</option>
            <option value="question.createBulk">question.createBulk</option>
            <option value="question.delete">question.delete</option>
            <option value="vocab.create">vocab.create</option>
            <option value="vocab.createBulk">vocab.createBulk</option>
            <option value="grammar.create">grammar.create</option>
            <option value="grammar.createBulk">grammar.createBulk</option>
            <option value="planet.create">planet.create</option>
            <option value="planet.update">planet.update</option>
            <option value="planet.reorder">planet.reorder</option>
            <option value="school.create">school.create</option>
            <option value="task.create">task.create</option>
            <option value="notification.create">notification.create</option>
            <option value="media.upload">media.upload</option>
            <option value="media.delete">media.delete</option>
            <option value="media.purgeOrphans">media.purgeOrphans</option>
            <option value="user.create">user.create</option>
            <option value="user.update">user.update</option>
            <option value="user.resetPassword">user.resetPassword</option>
            <option value="user.adjustPoints">user.adjustPoints</option>
            <option value="writing.grade">writing.grade</option>
            <option value="speaking.grade">speaking.grade</option>
            <option value="attempt.delete">attempt.delete</option>
            <option value="challengeRoom.forceClose">challengeRoom.forceClose</option>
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
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-medium text-indigo-700">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {log.targetType}
                      {log.targetId ? `:${log.targetId}` : ''}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
          <span>
            Tổng {total} bản ghi · Trang {page}/{totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Trang trước"
              className="inline-flex cursor-pointer items-center rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Trang sau"
              className="inline-flex cursor-pointer items-center rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Backup Dry-Run Preview Modal */}
      {dryRunDialog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Xem trước khôi phục sao lưu (Dry-Run)"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-800/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDryRunDialog(null)
          }}
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Xem trước Khôi phục (Dry-Run)
                </h2>
                <p className="mt-0.5 font-mono text-xs text-slate-500">{dryRunDialog.filename}</p>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setDryRunDialog(null)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-xs text-slate-600">
              Hệ thống đã phân tích file sao lưu mà <strong>chưa thay đổi CSDL</strong>. Dưới đây là
              số bản ghi dự kiến sẽ tạo mới hoặc cập nhật:
            </p>

            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                    <th className="px-3 py-2">Nhóm dữ liệu</th>
                    <th className="px-3 py-2 text-right">Tổng</th>
                    <th className="px-3 py-2 text-right text-emerald-700">Tạo mới</th>
                    <th className="px-3 py-2 text-right text-amber-700">Cập nhật</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dryRunDialog.preview.map((row) => (
                    <tr key={row.section}>
                      <td className="px-3 py-2 font-medium text-slate-800">
                        {SECTION_LABEL_MAP[row.section] ?? row.section}
                      </td>
                      <td className="px-3 py-2 text-right font-mono">{row.total}</td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-emerald-700">
                        +{row.wouldCreate}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-semibold text-amber-700">
                        ~{row.wouldUpdate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDryRunDialog(null)}
                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={importBackup.isPending}
                onClick={() => void handleConfirmRestore()}
                className="cursor-pointer rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                Tiến hành khôi phục
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
