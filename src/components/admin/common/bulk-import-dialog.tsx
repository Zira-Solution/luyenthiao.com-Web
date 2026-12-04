'use client'

import { Download, FileUp, Loader2 } from 'lucide-react'
import { useMemo, useRef, useState, type ChangeEvent, type ReactElement } from 'react'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui'
import { downloadTextFile, parseTabularOrJsonInput } from '@/lib/csv-import'

export interface BulkImportParseResult<T> {
  items: T[]
  errors: string[]
}

export interface BulkImportDialogProps<T> {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  templateFilename: string
  csvTemplate: string
  jsonTemplate: string
  mapRawItems: (rows: Record<string, unknown>[]) => BulkImportParseResult<T>
  summarizeItem: (item: T) => string
  onImport: (items: T[]) => Promise<{ createdCount: number }>
}

export function BulkImportDialog<T>({
  open,
  onOpenChange,
  title,
  description,
  templateFilename,
  csvTemplate,
  jsonTemplate,
  mapRawItems,
  summarizeItem,
  onImport,
}: BulkImportDialogProps<T>): ReactElement {
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [rawText, setRawText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const parsed = useMemo(() => {
    if (!rawText.trim()) return { items: [] as T[], errors: [] as string[], parseError: null }
    try {
      const rows = parseTabularOrJsonInput(rawText)
      const normalized = rows.filter(
        (r): r is Record<string, unknown> => Boolean(r) && typeof r === 'object' && !Array.isArray(r),
      )
      if (normalized.length === 0) {
        return {
          items: [] as T[],
          errors: ['Không tìm thấy dòng dữ liệu hợp lệ (cần mảng JSON hoặc CSV có dòng tiêu đề).'],
          parseError: null,
        }
      }
      const mapped = mapRawItems(normalized)
      return { ...mapped, parseError: null }
    } catch (err) {
      return {
        items: [] as T[],
        errors: [] as string[],
        parseError: err instanceof Error ? err.message : 'Định dạng dữ liệu không hợp lệ.',
      }
    }
  }, [rawText, mapRawItems])

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setSubmitError(null)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') setRawText(reader.result)
    }
    reader.readAsText(file, 'utf-8')
  }

  const handleConfirm = async () => {
    if (parsed.items.length === 0 || submitting) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      await onImport(parsed.items)
      setRawText('')
      onOpenChange(false)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Import thất bại.')
    } finally {
      setSubmitting(false)
    }
  }

  const allErrors = parsed.parseError ? [parsed.parseError, ...parsed.errors] : parsed.errors

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl border-slate-200 bg-white text-slate-900">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-900">{title}</DialogTitle>
          <p className="text-xs text-slate-500">{description}</p>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.json,text/csv,application/json"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileUp className="size-3.5" />
              Chọn file CSV / JSON
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(`${templateFilename}.csv`, csvTemplate)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="size-3.5" />
              Tải mẫu CSV
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  `${templateFilename}.json`,
                  jsonTemplate,
                  'application/json;charset=utf-8',
                )
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Download className="size-3.5" />
              Tải mẫu JSON
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Hoặc dán trực tiếp nội dung CSV / JSON vào đây
            </label>
            <textarea
              rows={8}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value)
                setSubmitError(null)
              }}
              placeholder={csvTemplate}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900"
            />
          </div>

          {allErrors.length > 0 && (
            <div className="max-h-28 overflow-y-auto rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {allErrors.slice(0, 6).map((err, i) => (
                <p key={i}>• {err}</p>
              ))}
              {allErrors.length > 6 && <p>… và {allErrors.length - 6} lỗi khác.</p>}
            </div>
          )}

          {submitError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {submitError}
            </div>
          )}

          {parsed.items.length > 0 && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
              <p className="mb-1.5 text-xs font-semibold text-emerald-800">
                Hợp lệ {parsed.items.length} mục sẵn sàng import (xem trước 5 dòng đầu):
              </p>
              <ul className="space-y-1 text-xs text-emerald-900">
                {parsed.items.slice(0, 5).map((item, idx) => (
                  <li key={idx} className="truncate">
                    {idx + 1}. {summarizeItem(item)}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={parsed.items.length === 0 || submitting}
              onClick={() => void handleConfirm()}
              className="bg-admin-primary hover:bg-admin-primary-hover inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {submitting && <Loader2 className="size-3.5 animate-spin" />}
              Import {parsed.items.length > 0 ? `(${parsed.items.length})` : ''}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
