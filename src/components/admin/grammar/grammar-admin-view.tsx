'use client'

import { ChevronLeft, ChevronRight, FileUp, Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useState, type ReactElement } from 'react'

import { GrammarFormDialog } from './grammar-form-dialog'

import { useAdminFeedback } from '@/components/admin/common/admin-feedback-provider'
import { BulkImportDialog } from '@/components/admin/common/bulk-import-dialog'
import { AdminPageHeader } from '@/components/admin/shell'
import { ROUTES } from '@/constants'
import {
  useAdminGrammar,
  useAdminPlanets,
  useBulkCreateAdminGrammar,
  useCreateAdminGrammar,
  useDeleteAdminGrammar,
  useUpdateAdminGrammar,
} from '@/hooks/admin'
import { useDebouncedValue } from '@/lib/use-debounced-value'
import type { GrammarTopic, SaveAdminGrammarInput } from '@/schemas/grammar'

const PAGE_LIMIT = 20

export function GrammarAdminView(): ReactElement {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search, 300)
  const [level, setLevel] = useState('all')
  const [activeFilter, setActiveFilter] = useState<'all' | 'true' | 'false'>('all')
  const [page, setPage] = useState(1)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [editing, setEditing] = useState<GrammarTopic | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [importNotice, setImportNotice] = useState<string | null>(null)

  const { data, isLoading, error } = useAdminGrammar({
    level: level === 'all' ? undefined : level,
    active: activeFilter === 'all' ? undefined : activeFilter === 'true',
    q: debouncedSearch.trim() || undefined,
    page,
    limit: PAGE_LIMIT,
  })
  const { data: planets = [] } = useAdminPlanets()
  const createGrammar = useCreateAdminGrammar()
  const bulkCreateGrammar = useBulkCreateAdminGrammar()
  const updateGrammar = useUpdateAdminGrammar()
  const deleteGrammar = useDeleteAdminGrammar()
  const { confirm, notifySuccess, notifyError } = useAdminFeedback()

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT))

  const levelOptions = planets.map((p) => ({ slug: p.slug, name: p.name || p.slug }))

  const handleSave = async (input: SaveAdminGrammarInput, editingId?: number) => {
    if (editingId) {
      await updateGrammar.mutateAsync({ id: editingId, input })
    } else {
      await createGrammar.mutateAsync(input)
    }
    setDialogOpen(false)
    setEditing(null)
  }

  const handleDelete = async (item: GrammarTopic) => {
    const ok = await confirm({
      title: `Xóa chủ điểm ngữ pháp "${item.title}"?`,
      description: 'Học viên sẽ không còn thấy chủ điểm này trong Sổ tay Ngữ pháp.',
      confirmLabel: 'Xóa ngữ pháp',
      variant: 'danger',
    })
    if (!ok) return
    setActionError(null)
    try {
      await deleteGrammar.mutateAsync(item.id)
      notifySuccess('Đã xóa chủ điểm ngữ pháp', item.title)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không xóa được chủ điểm ngữ pháp.'
      setActionError(msg)
      notifyError('Xóa ngữ pháp thất bại', msg)
    }
  }

  return (
    <>
      <AdminPageHeader
        title="Quản lý Ngữ pháp"
        description="Quản lý kho chủ điểm ngữ pháp, công thức, ví dụ song ngữ hiển thị trong tab Ngữ pháp của Sổ tay."
        breadcrumbs={[{ label: 'Trang chủ', href: ROUTES.HOME }, { label: 'Ngữ pháp' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <FileUp className="size-4" aria-hidden="true" />
              Import CSV / JSON
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(null)
                setDialogOpen(true)
              }}
              className="bg-admin-primary hover:bg-admin-primary-hover inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="size-4" aria-hidden="true" />
              Thêm ngữ pháp
            </button>
          </div>
        }
      />

      {importNotice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {importNotice}
        </div>
      )}

      <div className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4">
        <div className="relative sm:col-span-2">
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
            placeholder="Tìm theo tiêu đề hoặc công thức..."
            aria-label="Tìm chủ điểm ngữ pháp"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900"
          />
        </div>
        <select
          value={level}
          onChange={(e) => {
            setLevel(e.target.value)
            setPage(1)
          }}
          aria-label="Lọc cấp độ"
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
        >
          <option value="all">Tất cả cấp độ</option>
          {levelOptions.map((opt) => (
            <option key={opt.slug} value={opt.slug}>
              {opt.name}
            </option>
          ))}
          <option value="ielts">IELTS</option>
        </select>
        <select
          value={activeFilter}
          onChange={(e) => {
            setActiveFilter(e.target.value as 'all' | 'true' | 'false')
            setPage(1)
          }}
          aria-label="Lọc trạng thái"
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
        >
          <option value="all">Mọi trạng thái</option>
          <option value="true">Đang bật</option>
          <option value="false">Đang tắt</option>
        </select>
      </div>

      {actionError && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500">
          <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
          Đang tải danh sách ngữ pháp…
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          Không tải được dữ liệu ngữ pháp: {error instanceof Error ? error.message : String(error)}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-14 text-center text-sm text-slate-500">
          Không có chủ điểm ngữ pháp nào khớp bộ lọc.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wider text-slate-600 uppercase">
                  <th className="px-4 py-3">Chủ điểm</th>
                  <th className="px-4 py-3">Công thức</th>
                  <th className="px-4 py-3">Cấp độ</th>
                  <th className="px-4 py-3">Thứ tự</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{item.title}</p>
                      {item.summary && <p className="text-xs text-slate-500">{item.summary}</p>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {item.formula || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase">
                      {item.level}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{item.sortOrder}</td>
                    <td className="px-4 py-3">
                      {item.active ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          Đang bật
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                          Đang tắt
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(item)
                            setDialogOpen(true)
                          }}
                          aria-label={`Sửa ${item.title}`}
                          className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item)}
                          disabled={deleteGrammar.isPending}
                          aria-label={`Xóa ${item.title}`}
                          className="cursor-pointer rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <span>
              Trang {page} / {totalPages} · Tổng {total} chủ điểm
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
      )}

      <GrammarFormDialog
        open={dialogOpen}
        editing={editing}
        submitting={createGrammar.isPending || updateGrammar.isPending}
        levelOptions={levelOptions}
        onClose={() => {
          setDialogOpen(false)
          setEditing(null)
        }}
        onSave={handleSave}
      />

      <BulkImportDialog<SaveAdminGrammarInput>
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Import hàng loạt chủ điểm Ngữ pháp"
        description="Hỗ trợ file CSV hoặc JSON tối đa 200 chủ điểm. Cột bắt buộc: title, explanation."
        templateFilename="mau-ngu-phap"
        csvTemplate={
          'title,level,summary,formula,explanation,exampleEn,exampleVi,tips,sortOrder,active\nThì Hiện Tại Đơn,starters,Diễn tả thói quen,S + V(s/es),"Dùng để nói về thói quen hàng ngày hoặc sự thật hiển nhiên.",I go to school every day.,Tôi đi học mỗi ngày.,Thêm -s/-es với ngôi he/she/it.,1,true'
        }
        jsonTemplate={JSON.stringify(
          [
            {
              title: 'Thì Hiện Tại Tiếp Diễn',
              level: 'movers',
              summary: 'Diễn tả hành động đang xảy ra',
              formula: 'S + am/is/are + V-ing',
              explanation: 'Dùng để mô tả việc đang diễn ra ngay lúc nói.',
              examples: [{ en: 'She is reading a book.', vi: 'Cô ấy đang đọc một quyển sách.' }],
              tips: 'Dấu hiệu nhận biết: now, at the moment.',
              sortOrder: 2,
              active: true,
            },
          ],
          null,
          2,
        )}
        mapRawItems={(rows) => {
          const out: SaveAdminGrammarInput[] = []
          const errs: string[] = []
          rows.forEach((r, idx) => {
            const title = typeof r.title === 'string' ? r.title.trim() : ''
            const explanation = typeof r.explanation === 'string' ? r.explanation.trim() : ''
            if (!title || !explanation) {
              errs.push(`Dòng ${idx + 1}: thiếu \`title\` hoặc \`explanation\`.`)
              return
            }
            const examples = Array.isArray(r.examples)
              ? r.examples
                  .filter(
                    (ex): ex is { en: string; vi: string } =>
                      Boolean(ex) && typeof ex === 'object' && 'en' in ex,
                  )
              : typeof r.exampleEn === 'string' && r.exampleEn.trim()
                ? [{ en: r.exampleEn.trim(), vi: typeof r.exampleVi === 'string' ? r.exampleVi.trim() : '' }]
                : []
            out.push({
              title,
              level: typeof r.level === 'string' && r.level.trim() ? r.level.trim() : 'starters',
              summary: typeof r.summary === 'string' ? r.summary.trim() : '',
              formula: typeof r.formula === 'string' ? r.formula.trim() : '',
              explanation,
              examples,
              tips: typeof r.tips === 'string' ? r.tips.trim() : '',
              sortOrder: Number.parseInt(String(r.sortOrder ?? '0'), 10) || 0,
              active: r.active === false || r.active === 'false' ? false : true,
            })
          })
          return { items: out, errors: errs }
        }}
        summarizeItem={(item) => `${item.title} (${item.level}) — ${item.formula || item.summary}`}
        onImport={async (payload) => {
          const res = await bulkCreateGrammar.mutateAsync(payload)
          setImportNotice(`Đã import thành công ${res.createdCount} chủ điểm ngữ pháp.`)
          return res
        }}
      />
    </>
  )
}
