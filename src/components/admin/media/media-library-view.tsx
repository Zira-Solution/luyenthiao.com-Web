'use client'

import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  FolderOpen,
  ImageIcon,
  Loader2,
  Music,
  ScanSearch,
  Search,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react'
import { useRef, useState, type ChangeEvent, type DragEvent, type ReactElement } from 'react'

import { useAdminFeedback } from '@/components/admin/common/admin-feedback-provider'
import { AdminPageHeader } from '@/components/admin/shell'
import { ROUTES } from '@/constants'
import {
  useDeleteR2Upload,
  usePurgeR2Orphans,
  useR2Uploads,
  useUploadR2File,
} from '@/hooks/admin'
import { useMediaLibrary } from '@/hooks/use-media-library'
import type { MediaKind } from '@/lib/admin-media'
import { listR2Uploads, scanR2MediaUsage } from '@/lib/api/admin'
import { cn } from '@/lib/utils'
import type { MediaUsageScan, R2UploadItem } from '@/schemas/admin-upload'
import { useAuthStore } from '@/store/auth-store'

type MediaTab = 'r2' | 'builtin-image' | 'builtin-audio'

interface UploadQueueEntry {
  id: string
  name: string
  size: number
  status: 'queued' | 'uploading' | 'done' | 'error'
  url?: string
  error?: string
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function MediaLibraryView(): ReactElement {
  const isAdmin = useAuthStore((s) => s.user?.role === 'ADMIN')
  const { confirm, notifySuccess, notifyError, notifyWarning } = useAdminFeedback()

  const [tab, setTab] = useState<MediaTab>('r2')
  const [r2KindFilter, setR2KindFilter] = useState<'all' | MediaKind>('all')
  const [onlyOrphans, setOnlyOrphans] = useState(false)
  const [search, setSearch] = useState('')
  const [extraR2, setExtraR2] = useState<{
    filter: string
    items: R2UploadItem[]
    nextCursor: string | null
  } | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [copiedPath, setCopiedPath] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Multi-file upload & Drag-Drop state
  const [dragActive, setDragActive] = useState(false)
  const [uploadQueue, setUploadQueue] = useState<UploadQueueEntry[]>([])
  const [uploadingBatch, setUploadingBatch] = useState(false)

  // Orphan media scanner state
  const [scanningUsage, setScanningUsage] = useState(false)
  const [usageScan, setUsageScan] = useState<MediaUsageScan | null>(null)

  const imageInputRef = useRef<HTMLInputElement | null>(null)
  const audioInputRef = useRef<HTMLInputElement | null>(null)

  const queryType = r2KindFilter === 'all' ? undefined : r2KindFilter
  const { data: r2Data, isLoading: r2Loading, error: r2Error } = useR2Uploads(
    { type: queryType },
    tab === 'r2',
  )
  const builtinKind: MediaKind = tab === 'builtin-audio' ? 'audio' : 'image'
  const {
    data: builtinData,
    isLoading: builtinLoading,
    error: builtinError,
  } = useMediaLibrary(builtinKind)

  const uploadMutation = useUploadR2File()
  const deleteMutation = useDeleteR2Upload()
  const purgeOrphansMutation = usePurgeR2Orphans()

  const baseR2Items = r2Data?.items ?? []
  const mergedR2Items =
    extraR2 && extraR2.filter === r2KindFilter ? [...baseR2Items, ...extraR2.items] : baseR2Items
  const currentCursor =
    extraR2 && extraR2.filter === r2KindFilter ? extraR2.nextCursor : (r2Data?.nextCursor ?? null)

  // When filtering strictly by orphans after a scan, display the full scanned orphan list directly.
  const sourceR2Items =
    onlyOrphans && usageScan
      ? usageScan.orphans.filter((item) =>
          r2KindFilter === 'all' ? true : item.kind === r2KindFilter,
        )
      : mergedR2Items

  const q = search.trim().toLowerCase()
  const filteredR2 = sourceR2Items.filter((item) =>
    q ? item.name.toLowerCase().includes(q) || item.key.toLowerCase().includes(q) : true,
  )
  const filteredBuiltin = (builtinData ?? []).filter((item) =>
    q ? item.name.toLowerCase().includes(q) || item.dir.toLowerCase().includes(q) : true,
  )

  const handleCopy = async (path: string) => {
    try {
      await navigator.clipboard.writeText(path)
      setCopiedPath(path)
      notifySuccess('Đã sao chép đường dẫn', path)
      setTimeout(() => setCopiedPath((prev) => (prev === path ? null : prev)), 1800)
    } catch {
      const msg = 'Trình duyệt không hỗ trợ copy tự động, hãy chọn thủ công URL.'
      setErrorMsg(msg)
      notifyError('Không thể copy tự động', msg)
    }
  }

  const uploadFilesBatch = async (files: File[]) => {
    if (files.length === 0 || uploadingBatch) return
    setErrorMsg(null)
    setNotice(null)
    setTab('r2')
    setUploadingBatch(true)

    const initialQueue: UploadQueueEntry[] = files.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      name: file.name,
      size: file.size,
      status: 'queued',
    }))
    setUploadQueue(initialQueue)

    let okCount = 0
    let failCount = 0

    for (let i = 0; i < files.length; i++) {
      const file = files[i]!
      const entryId = initialQueue[i]!.id
      setUploadQueue((prev) =>
        prev.map((row) => (row.id === entryId ? { ...row, status: 'uploading' } : row)),
      )
      try {
        const uploaded = await uploadMutation.mutateAsync(file)
        okCount += 1
        setUploadQueue((prev) =>
          prev.map((row) =>
            row.id === entryId ? { ...row, status: 'done', url: uploaded.url } : row,
          ),
        )
      } catch (err) {
        failCount += 1
        const msg = err instanceof Error ? err.message : 'Tải lên thất bại.'
        setUploadQueue((prev) =>
          prev.map((row) =>
            row.id === entryId ? { ...row, status: 'error', error: msg } : row,
          ),
        )
      }
    }

    setExtraR2(null)
    setUploadingBatch(false)

    if (okCount > 0 && failCount === 0) {
      const msg = `Đã tải thành công ${okCount} tệp lên Cloudflare R2.`
      setNotice(msg)
      notifySuccess('Upload hoàn tất', msg)
    } else if (okCount > 0 && failCount > 0) {
      const msg = `Tải xong ${okCount}/${files.length} tệp (${failCount} tệp lỗi).`
      setNotice(msg)
      notifyWarning('Upload hoàn tất một phần', msg)
    } else {
      const msg = `Tải lên thất bại ${failCount} tệp.`
      setErrorMsg(msg)
      notifyError('Upload thất bại', msg)
    }
  }

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (selected.length > 0) {
      void uploadFilesBatch(selected)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragActive(false)
    const dropped = Array.from(event.dataTransfer.files ?? [])
    if (dropped.length > 0) {
      void uploadFilesBatch(dropped)
    }
  }

  const handleScanUsage = async () => {
    setScanningUsage(true)
    setErrorMsg(null)
    try {
      const scan = await scanR2MediaUsage()
      setUsageScan(scan)
      setTab('r2')
      if (!scan.configured) {
        notifyWarning('Chưa cấu hình Cloudflare R2', 'Không thể quét tệp khi R2 chưa được bật.')
      } else {
        notifySuccess(
          'Quét tài nguyên R2 hoàn tất',
          `Đã quét ${scan.totalScanned} tệp: ${scan.usedCount} đang dùng, ${scan.orphanCount} mồ côi (${formatBytes(scan.totalOrphanBytes)}).`,
        )
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không quét được tham chiếu tệp R2.'
      setErrorMsg(msg)
      notifyError('Quét file mồ côi thất bại', msg)
    } finally {
      setScanningUsage(false)
    }
  }

  const handleDelete = async (item: R2UploadItem) => {
    const refs = usageScan?.usageByKey[item.key]
    const hasRefs = Boolean(refs && refs.length > 0)

    const ok = await confirm({
      title: hasRefs
        ? `CẢNH BÁO: Tệp "${item.name}" đang được sử dụng!`
        : `Xóa vĩnh viễn tệp "${item.name}" khỏi Cloudflare R2?`,
      description: hasRefs
        ? `Tệp này hiện đang được gắn tại ${refs!.length} vị trí trong hệ thống. Xóa sẽ làm hỏng ảnh/audio hiển thị với học viên!`
        : 'Tệp sẽ bị xóa vĩnh viễn khỏi Cloudflare R2 và không thể khôi phục.',
      detail: hasRefs
        ? `Đang dùng bởi:\n${refs!.map((r) => `• ${r}`).join('\n')}`
        : `Khóa R2: ${item.key} (${formatBytes(item.size)})`,
      confirmLabel: hasRefs ? 'Vẫn xóa vĩnh viễn' : 'Xóa tệp R2',
      variant: 'danger',
      ...(hasRefs ? { requireText: 'XOA' } : {}),
    })
    if (!ok) return

    setErrorMsg(null)
    setNotice(null)
    try {
      await deleteMutation.mutateAsync(item.key)
      setUsageScan((prev) => {
        if (!prev) return prev
        const nextOrphans = prev.orphans.filter((o) => o.key !== item.key)
        const nextUsage = { ...prev.usageByKey }
        delete nextUsage[item.key]
        const wasOrphan = prev.orphans.some((o) => o.key === item.key)
        return {
          ...prev,
          totalScanned: Math.max(0, prev.totalScanned - 1),
          usedCount: wasOrphan ? prev.usedCount : Math.max(0, prev.usedCount - 1),
          orphanCount: nextOrphans.length,
          totalOrphanBytes: nextOrphans.reduce((sum, o) => sum + o.size, 0),
          usageByKey: nextUsage,
          orphans: nextOrphans,
        }
      })
      const msg = `Đã xóa tệp ${item.name} khỏi R2.`
      setNotice(msg)
      notifySuccess('Đã xóa tệp R2', item.name)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Xóa tệp R2 thất bại.'
      setErrorMsg(msg)
      notifyError('Xóa tệp R2 thất bại', msg)
    }
  }

  const handlePurgeAllOrphans = async () => {
    if (!usageScan || usageScan.orphans.length === 0) return
    const batch = usageScan.orphans.slice(0, 100)
    const batchBytes = batch.reduce((s, o) => s + o.size, 0)

    const ok = await confirm({
      title: `Dọn sạch ${batch.length} file R2 mồ côi?`,
      description: `Hệ thống sẽ xác minh lại lần cuối trước khi xóa để không bao giờ xóa nhầm tệp vừa được gắn vào đề thi.`,
      detail: `Số file sẽ xóa: ${batch.length} / ${usageScan.orphanCount}\nDung lượng giải phóng ước tính: ${formatBytes(batchBytes)}\n(Các file ghi âm Speaking trong thư mục rec/ luôn được bảo vệ.)`,
      confirmLabel: `Dọn ${batch.length} file mồ côi`,
      variant: 'danger',
      requireText: 'XOA',
    })
    if (!ok) return

    setErrorMsg(null)
    setNotice(null)
    try {
      const res = await purgeOrphansMutation.mutateAsync(batch.map((o) => o.key))
      const msg = `Đã dọn ${res.deletedCount} file mồ côi${res.skippedInUse.length > 0 ? ` (bỏ qua ${res.skippedInUse.length} file đang dùng)` : ''}${res.failed.length > 0 ? ` (${res.failed.length} lỗi)` : ''}.`
      setNotice(msg)
      notifySuccess('Dọn file R2 mồ côi hoàn tất', msg)
      setExtraR2(null)
      const freshScan = await scanR2MediaUsage()
      setUsageScan(freshScan)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Dọn file mồ côi thất bại.'
      setErrorMsg(msg)
      notifyError('Dọn file mồ côi thất bại', msg)
    }
  }

  const handleLoadMore = async () => {
    if (!currentCursor || loadingMore) return
    setLoadingMore(true)
    try {
      const page = await listR2Uploads({ type: queryType, cursor: currentCursor })
      setExtraR2((prev) => ({
        filter: r2KindFilter,
        items:
          prev && prev.filter === r2KindFilter ? [...prev.items, ...page.items] : page.items,
        nextCursor: page.nextCursor,
      }))
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không tải thêm được danh sách R2.'
      setErrorMsg(msg)
      notifyError('Tải thêm R2 thất bại', msg)
    } finally {
      setLoadingMore(false)
    }
  }

  const queueDoneCount = uploadQueue.filter(
    (qItem) => qItem.status === 'done' || qItem.status === 'error',
  ).length
  const queueProgressPct =
    uploadQueue.length > 0 ? Math.round((queueDoneCount / uploadQueue.length) * 100) : 0

  return (
    <>
      <AdminPageHeader
        title="Thư viện Media & Cloudflare R2"
        description="Kéo-thả tải nhiều ảnh/âm thanh lên Cloudflare R2, quét tệp mồ côi không còn tham chiếu và quản lý kho tài nguyên tĩnh."
        breadcrumbs={[{ label: 'Trang chủ', href: ROUTES.HOME }, { label: 'Thư viện Media' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={imageInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={handleFileInputChange}
            />
            <input
              ref={audioInputRef}
              type="file"
              multiple
              accept="audio/*"
              className="hidden"
              onChange={handleFileInputChange}
            />
            <button
              type="button"
              disabled={scanningUsage}
              onClick={() => void handleScanUsage()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
            >
              {scanningUsage ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <ScanSearch className="size-4" aria-hidden="true" />
              )}
              {scanningUsage ? 'Đang quét R2...' : 'Quét file mồ côi'}
            </button>
            <button
              type="button"
              disabled={uploadingBatch}
              onClick={() => imageInputRef.current?.click()}
              className="bg-admin-primary hover:bg-admin-primary-hover inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold text-white shadow-xs disabled:opacity-60"
            >
              <Upload className="size-4" aria-hidden="true" />
              Tải nhiều ảnh
            </button>
            <button
              type="button"
              disabled={uploadingBatch}
              onClick={() => audioInputRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <Music className="size-4 text-indigo-600" aria-hidden="true" />
              Tải nhiều audio
            </button>
          </div>
        }
      />

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {errorMsg}
        </div>
      )}

      {notice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {/* Drag & Drop Multi-file Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragActive(true)
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={cn(
          'mb-4 rounded-xl border-2 border-dashed p-5 text-center transition-colors',
          dragActive
            ? 'border-admin-primary bg-blue-50/70'
            : 'border-slate-300 bg-white hover:border-slate-400',
        )}
      >
        <div className="flex flex-col items-center justify-center gap-1.5">
          <Upload className="size-5 text-slate-400" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-800">
            Kéo thả nhiều tệp ảnh (PNG, JPG, WebP, ICO) hoặc âm thanh (MP3, OGG, WAV, M4A, WebM) vào
            đây để tải lên R2
          </p>
          <p className="text-xs text-slate-500">
            Hoặc dùng nút &quot;Tải nhiều ảnh&quot; / &quot;Tải nhiều audio&quot; ở góc trên.
          </p>
        </div>

        {uploadQueue.length > 0 && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-left">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
              <span>
                Tiến trình tải lên: {queueDoneCount}/{uploadQueue.length} tệp ({queueProgressPct}%)
              </span>
              {!uploadingBatch && (
                <button
                  type="button"
                  onClick={() => setUploadQueue([])}
                  className="cursor-pointer text-slate-500 underline hover:text-slate-700"
                >
                  Ẩn danh sách
                </button>
              )}
            </div>
            <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="bg-admin-primary h-full transition-all duration-300"
                style={{ width: `${queueProgressPct}%` }}
              />
            </div>
            <div className="max-h-36 space-y-1.5 overflow-y-auto">
              {uploadQueue.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 rounded-md bg-white px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate font-medium text-slate-800">
                    {entry.name}{' '}
                    <span className="text-slate-400">({formatBytes(entry.size)})</span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1">
                    {entry.status === 'queued' && (
                      <span className="text-slate-400">Đang chờ...</span>
                    )}
                    {entry.status === 'uploading' && (
                      <span className="inline-flex items-center gap-1 text-blue-600">
                        <Loader2 className="size-3 animate-spin" />
                        Đang tải
                      </span>
                    )}
                    {entry.status === 'done' && (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                        <CheckCircle2 className="size-3.5" />
                        Xong
                      </span>
                    )}
                    {entry.status === 'error' && (
                      <span
                        className="inline-flex items-center gap-1 font-medium text-rose-700"
                        title={entry.error}
                      >
                        <XCircle className="size-3.5" />
                        {entry.error ?? 'Lỗi'}
                      </span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Orphan Media Scanner Summary Card */}
      {usageScan && usageScan.configured && (
        <div className="mb-4 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Sparkles className="size-4 text-indigo-600" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Kết quả quét đối chiếu Media R2 ({usageScan.totalScanned} tệp)
                </h2>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  {usageScan.usedCount} đang dùng
                </span>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {usageScan.orphanCount} file mồ côi ({formatBytes(usageScan.totalOrphanBytes)})
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Đã đối chiếu toàn bộ Đề thi, Kho câu hỏi, Hành tinh, SiteConfig, Từ vựng, Avatar và
                Speaking.
                {usageScan.excludedRecCount > 0 &&
                  ` Đang tự động bảo vệ ${usageScan.excludedRecCount} bản ghi âm học viên (rec/).`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={onlyOrphans}
                  onChange={(e) => setOnlyOrphans(e.target.checked)}
                  className="size-3.5 rounded border-slate-300"
                />
                Chỉ hiện file mồ côi
              </label>

              {isAdmin && usageScan.orphanCount > 0 && (
                <button
                  type="button"
                  disabled={purgeOrphansMutation.isPending}
                  onClick={() => void handlePurgeAllOrphans()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {purgeOrphansMutation.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  )}
                  Dọn {Math.min(100, usageScan.orphanCount)} file mồ côi
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTab('r2')}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                tab === 'r2'
                  ? 'bg-admin-primary text-white shadow-xs'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100',
              )}
            >
              <Cloud className="size-3.5" />
              Cloudflare R2
            </button>
            <button
              type="button"
              onClick={() => setTab('builtin-image')}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                tab === 'builtin-image'
                  ? 'bg-admin-primary text-white shadow-xs'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100',
              )}
            >
              <ImageIcon className="size-3.5" />
              Ảnh có sẵn (Local)
            </button>
            <button
              type="button"
              onClick={() => setTab('builtin-audio')}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                tab === 'builtin-audio'
                  ? 'bg-admin-primary text-white shadow-xs'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100',
              )}
            >
              <FolderOpen className="size-3.5" />
              Audio có sẵn (Local)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {tab === 'r2' && (
              <select
                value={r2KindFilter}
                onChange={(e) => {
                  setR2KindFilter(e.target.value as 'all' | MediaKind)
                  setExtraR2(null)
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <option value="all">Tất cả loại</option>
                <option value="image">Chỉ ảnh</option>
                <option value="audio">Chỉ audio</option>
              </select>
            )}
            <div className="relative w-56">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên tệp..."
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-900"
              />
            </div>
          </div>
        </div>

        <div className="p-5">
          {tab === 'r2' ? (
            r2Loading && !onlyOrphans ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                <Loader2 className="size-4 animate-spin" />
                Đang tải tệp trên R2...
              </div>
            ) : r2Error && !onlyOrphans ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                {r2Error instanceof Error ? r2Error.message : 'Chưa kết nối được Cloudflare R2.'}
              </div>
            ) : filteredR2.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                {onlyOrphans
                  ? 'Tuyệt vời! Không còn file R2 mồ côi nào.'
                  : 'Chưa có tệp nào phù hợp trên R2.'}
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredR2.map((item) => {
                    const isAudio =
                      item.kind === 'audio' ||
                      /\.(mp3|wav|ogg|m4a|webm)$/i.test(item.name) ||
                      item.key.startsWith('audio/')
                    const refs = usageScan?.usageByKey[item.key]
                    const isOrphan =
                      usageScan !== null && (!refs || refs.length === 0)
                    return (
                      <div
                        key={item.key}
                        className={cn(
                          'flex flex-col justify-between overflow-hidden rounded-xl border p-3',
                          isOrphan
                            ? 'border-amber-200 bg-amber-50/40'
                            : 'border-slate-200 bg-slate-50/50',
                        )}
                      >
                        <div className="mb-2.5 flex h-32 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-2">
                          {isAudio ? (
                            <audio controls src={item.url} className="w-full" />
                          ) : (
                            <img
                              src={item.url}
                              alt={item.name}
                              className="max-h-full max-w-full object-contain"
                            />
                          )}
                        </div>
                        <div>
                          <div className="mb-1 flex items-center justify-between gap-1.5">
                            <p
                              className="truncate text-xs font-semibold text-slate-800"
                              title={item.name}
                            >
                              {item.name}
                            </p>
                            <span className="shrink-0 text-[10px] text-slate-400">
                              {formatBytes(item.size)}
                            </span>
                          </div>
                          <p className="truncate font-mono text-[10px] text-slate-500">
                            {item.key}
                          </p>
                          {usageScan && (
                            <div className="mt-1.5">
                              {refs && refs.length > 0 ? (
                                <span
                                  title={refs.join('\n')}
                                  className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800"
                                >
                                  <CheckCircle2 className="size-3" />
                                  Đang dùng ({refs.length})
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                  <AlertTriangle className="size-3" />
                                  Chưa sử dụng (Mồ côi)
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200 pt-2">
                          <button
                            type="button"
                            onClick={() => void handleCopy(item.url)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                          >
                            {copiedPath === item.url ? (
                              <>
                                <Check className="size-3 text-emerald-600" />
                                Đã chép
                              </>
                            ) : (
                              <>
                                <Copy className="size-3" />
                                Copy URL
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={deleteMutation.isPending}
                            onClick={() => void handleDelete(item)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="size-3" />
                            Xóa
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
                {!onlyOrphans && currentCursor && (
                  <div className="mt-5 flex justify-center">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => void handleLoadMore()}
                      className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {loadingMore ? 'Đang tải thêm...' : 'Tải thêm từ R2'}
                    </button>
                  </div>
                )}
              </>
            )
          ) : builtinLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
              <Loader2 className="size-4 animate-spin" />
              Đang đọc thư viện cục bộ...
            </div>
          ) : builtinError ? (
            <p className="py-8 text-center text-sm text-rose-600">
              Không đọc được danh sách tài nguyên tĩnh.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredBuiltin.map((item) => (
                <div
                  key={item.path}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50 p-3"
                >
                  <div className="mb-2.5 flex h-28 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-2">
                    {tab === 'builtin-audio' ? (
                      <audio controls src={item.path} className="w-full" />
                    ) : (
                      <img
                        src={item.path}
                        alt={item.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    )}
                  </div>
                  <p className="truncate text-xs font-semibold text-slate-800">{item.name}</p>
                  <p className="truncate font-mono text-[10px] text-slate-500">{item.path}</p>
                  <button
                    type="button"
                    onClick={() => void handleCopy(item.path)}
                    className="mt-2.5 inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {copiedPath === item.path ? (
                      <>
                        <Check className="size-3 text-emerald-600" />
                        Đã chép đường dẫn
                      </>
                    ) : (
                      <>
                        <Copy className="size-3" />
                        Copy đường dẫn
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
