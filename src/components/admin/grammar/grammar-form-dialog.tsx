'use client'

import { Loader2, Plus, Trash2, X } from 'lucide-react'
import { useEffect, useState, type ReactElement } from 'react'

import type { GrammarExample, GrammarTopic, SaveAdminGrammarInput } from '@/schemas/grammar'

export interface GrammarFormDialogProps {
  open: boolean
  editing: GrammarTopic | null
  submitting: boolean
  levelOptions: { slug: string; name: string }[]
  onClose: () => void
  onSave: (input: SaveAdminGrammarInput, editingId?: number) => Promise<void>
}

export function GrammarFormDialog(props: GrammarFormDialogProps): ReactElement | null {
  if (!props.open) return null
  return <GrammarFormDialogInner key={props.editing?.id ?? 'new'} {...props} />
}

function GrammarFormDialogInner({
  editing,
  submitting,
  levelOptions,
  onClose,
  onSave,
}: GrammarFormDialogProps): ReactElement {
  const [title, setTitle] = useState(() => editing?.title ?? '')
  const [level, setLevel] = useState(() => editing?.level || levelOptions[0]?.slug || 'starters')
  const [summary, setSummary] = useState(() => editing?.summary ?? '')
  const [formula, setFormula] = useState(() => editing?.formula ?? '')
  const [explanation, setExplanation] = useState(() => editing?.explanation ?? '')
  const [tips, setTips] = useState(() => editing?.tips ?? '')
  const [sortOrder, setSortOrder] = useState(() => String(editing?.sortOrder ?? 0))
  const [active, setActive] = useState(() => editing?.active ?? true)
  const [examples, setExamples] = useState<GrammarExample[]>(() =>
    editing?.examples?.length ? editing.examples : [{ en: '', vi: '' }],
  )
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const updateExample = (index: number, patch: Partial<GrammarExample>) => {
    setExamples((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    if (!title.trim()) {
      setErrorMsg('Tiêu đề ngữ pháp không được để trống.')
      return
    }
    if (!explanation.trim()) {
      setErrorMsg('Giải thích ngữ pháp không được để trống.')
      return
    }
    const cleanExamples = examples
      .map((item) => ({ en: item.en.trim(), vi: item.vi.trim() }))
      .filter((item) => Boolean(item.en || item.vi))
    const parsedOrder = Number.parseInt(sortOrder, 10)
    try {
      await onSave(
        {
          title: title.trim(),
          level: level.trim() || 'starters',
          summary: summary.trim(),
          formula: formula.trim(),
          explanation: explanation.trim(),
          examples: cleanExamples,
          tips: tips.trim(),
          sortOrder: Number.isFinite(parsedOrder) && parsedOrder >= 0 ? parsedOrder : 0,
          active,
        },
        editing?.id,
      )
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không lưu được chủ điểm ngữ pháp.')
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editing ? 'Chỉnh sửa chủ điểm ngữ pháp' : 'Thêm chủ điểm ngữ pháp'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-800/40 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-lg font-semibold text-slate-900">
            {editing ? `Sửa: ${editing.title}` : 'Thêm chủ điểm ngữ pháp'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          {errorMsg && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {errorMsg}
            </p>
          )}

          <div>
            <label htmlFor="grammar-title" className="mb-1 block text-xs font-semibold text-slate-700">
              Tiêu đề <span className="text-red-500">*</span>
            </label>
            <input
              id="grammar-title"
              type="text"
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Present Simple (Thì hiện tại đơn)"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="grammar-level"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Cấp độ
              </label>
              <select
                id="grammar-level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {levelOptions.map((opt) => (
                  <option key={opt.slug} value={opt.slug}>
                    {opt.name}
                  </option>
                ))}
                {!levelOptions.some((o) => o.slug === 'ielts') && (
                  <option value="ielts">IELTS</option>
                )}
              </select>
            </div>
            <div>
              <label
                htmlFor="grammar-order"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Thứ tự hiển thị
              </label>
              <input
                id="grammar-order"
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="grammar-summary"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Tóm tắt ngắn
            </label>
            <input
              id="grammar-summary"
              type="text"
              maxLength={255}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Cách dùng chính của điểm ngữ pháp..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="grammar-formula"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Công thức cấu trúc
            </label>
            <input
              id="grammar-formula"
              type="text"
              maxLength={255}
              value={formula}
              onChange={(e) => setFormula(e.target.value)}
              placeholder="S + V(s/es) + O"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="grammar-explanation"
              className="mb-1 block text-xs font-semibold text-slate-700"
            >
              Giải thích chi tiết <span className="text-red-500">*</span>
            </label>
            <textarea
              id="grammar-explanation"
              rows={3}
              maxLength={5000}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Ví dụ minh họa</span>
              {examples.length < 10 && (
                <button
                  type="button"
                  onClick={() => setExamples((prev) => [...prev, { en: '', vi: '' }])}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  Thêm ví dụ
                </button>
              )}
            </div>
            {examples.map((ex, i) => (
              <div
                key={i}
                className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 sm:grid-cols-[1fr_1fr_auto]"
              >
                <input
                  type="text"
                  maxLength={500}
                  value={ex.en}
                  onChange={(e) => updateExample(i, { en: e.target.value })}
                  placeholder="Câu tiếng Anh"
                  aria-label={`Ví dụ tiếng Anh ${i + 1}`}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                />
                <input
                  type="text"
                  maxLength={500}
                  value={ex.vi}
                  onChange={(e) => updateExample(i, { vi: e.target.value })}
                  placeholder="Nghĩa tiếng Việt"
                  aria-label={`Dịch tiếng Việt ${i + 1}`}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900"
                />
                <button
                  type="button"
                  onClick={() =>
                    setExamples((prev) =>
                      prev.length <= 1 ? [{ en: '', vi: '' }] : prev.filter((_, idx) => idx !== i),
                    )
                  }
                  aria-label={`Xóa ví dụ ${i + 1}`}
                  className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-500 hover:border-red-200 hover:text-red-600"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="grammar-tips" className="mb-1 block text-xs font-semibold text-slate-700">
              Mẹo ghi nhớ / lưu ý
            </label>
            <textarea
              id="grammar-tips"
              rows={2}
              maxLength={2000}
              value={tips}
              onChange={(e) => setTips(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="size-4 rounded border-slate-300 text-blue-600"
            />
            Hiển thị cho học viên trong Sổ tay Ngữ pháp
          </label>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bg-admin-primary hover:bg-admin-primary-hover inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {editing ? 'Lưu thay đổi' : 'Thêm ngữ pháp'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
