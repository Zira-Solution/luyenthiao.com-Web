'use client'

import {
  Check,
  Cloud,
  Copy,
  FolderOpen,
  ImageIcon,
  Loader2,
  Music,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { useRef, useState, type ChangeEvent, type ReactElement } from 'react'

import { AdminPageHeader } from '@/components/admin/shell'
import { ROUTES } from '@/constants'
import { useDeleteR2Upload, useR2Uploads, useUploadR2File } from '@/hooks/admin'
import { useMediaLibrary } from '@/hooks/use-media-library'
import type { MediaKind } from '@/lib/admin-media'
import { listR2Uploads } from '@/lib/api/admin'
import { cn } from '@/lib/utils'
import type { R2UploadItem } from '@/schemas/admin-upload'

type MediaTab = 'r2' | 'builtin-image' | 'builtin-audio'

export function MediaLibraryView(): ReactElement {
  const [tab, setTab] = useState<MediaTab>('r2')
  const [r2KindFilter, setR2KindFilter] = useState<'all' | MediaKind>('all')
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

  const baseR2Items = r2Data?.items ?? []
  const mergedR2Items =
    extraR2 && extraR2.filter === r2KindFilter ? [...baseR2Items, ...extraR2.items] : baseR2Items
  const currentCursor =
    extraR2 && extraR2.filter === r2KindFilter ? extraR2.nextCursor : (r2Data?.nextCursor ?? null)

  const q = search.trim().toLowerCase()
  const filteredR2 = mergedR2Items.filter((item) =>
    q ? item.name.toLowerCase().includes(q) || item.key.toLowerCase().includes(q) : true,
  )
  const filteredBuiltin = (builtinData ?? []).filter((item) =>
    q ? item.name.toLowerCase().includes(q) || item.dir.toLowerCase().includes(q) : true,
  )

  const handleCopy = async (path: string) => {
    try {
      await navigator.clipboard.writeText(path)
      setCopiedPath(path)
      setTimeout(() => setCopiedPath((prev) => (prev === path ? null : prev)), 1800)
    } catch {
      setErrorMsg('Trình duyệt không hỗ trợ copy tự động, hãy chọn thủ công URL.')
    }
  }

  const handleUpload = async (_kind: MediaKind, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setErrorMsg(null)
    setNotice(null)
    try {
      const uploaded = await uploadMutation.mutateAsync(file)
      setExtraR2(null)
      setNotice(`Đã tải lên R2: ${file.name} (${uploaded.url})`)
      setTab('r2')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Tải file lên R2 thất bại.')
    }
  }

  const handleDelete = async (item: R2UploadItem) => {
    if (!window.confirm(`Xóa vĩnh viễn tệp "${item.name}" khỏi Cloudflare R2?`)) return
    setErrorMsg(null)
    setNotice(null)
    try {
      await deleteMutation.mutateAsync(item.key)
      setNotice(`Đã xóa tệp ${item.name} khỏi R2.`)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Xóa tệp R2 thất bại.')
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
      setErrorMsg(err instanceof Error ? err.message : 'Không tải thêm được danh sách R2.')
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Thư viện Media & Cloudflare R2"
        description="Quản lý tập trung ảnh minh họa, file âm thanh nghe/nói trên Cloudflare R2 và kho tài nguyên tĩnh có sẵn."
        breadcrumbs={[{ label: 'Trang chủ', href: ROUTES.HOME }, { label: 'Thư viện Media' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleUpload('image', e)}
            />
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => void handleUpload('audio', e)}
            />
            <button
              type="button"
              disabled={uploadMutation.isPending}
              onClick={() => imageInputRef.current?.click()}
              className="bg-admin-primary hover:bg-admin-primary-hover inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold text-white shadow-xs disabled:opacity-60"
            >
              <Upload className="size-4" aria-hidden="true" />
              Tải ảnh lên R2
            </button>
            <button
              type="button"
              disabled={uploadMutation.isPending}
              onClick={() => audioInputRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <Music className="size-4 text-indigo-600" aria-hidden="true" />
              Tải audio lên R2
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
            r2Loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                <Loader2 className="size-4 animate-spin" />
                Đang tải tệp trên R2...
              </div>
            ) : r2Error ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                {r2Error instanceof Error ? r2Error.message : 'Chưa kết nối được Cloudflare R2.'}
              </div>
            ) : filteredR2.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Chưa có tệp nào phù hợp trên R2.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredR2.map((item) => {
                    const isAudio =
                      /\.(mp3|wav|ogg|m4a|webm)$/i.test(item.name) ||
                      item.key.startsWith('audio/')
                    return (
                      <div
                        key={item.key}
                        className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50 p-3"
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
                          <p className="truncate text-xs font-semibold text-slate-800" title={item.name}>
                            {item.name}
                          </p>
                          <p className="truncate font-mono text-[10px] text-slate-500">{item.key}</p>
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
                {currentCursor && (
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
