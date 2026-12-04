import { Check, Loader2, Sparkles } from 'lucide-react'
import type { ReactElement } from 'react'

export interface GradingAiPanelProps {
  aiScore?: number | null
  aiFeedback?: unknown
  maxScore: number
  onGenerateAi?: () => void
  isGeneratingAi?: boolean
  aiError?: string | null
  onApplyAi?: () => void
  appliedNotice?: string | null
}

function formatAiFeedbackLines(raw: unknown): { label?: string; text: string }[] {
  if (raw == null) return []
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    return trimmed ? [{ text: trimmed }] : []
  }
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>
    const out: { label?: string; text: string }[] = []
    if (typeof obj.comment === 'string' && obj.comment.trim()) {
      out.push({ label: 'Nhận xét AI', text: obj.comment.trim() })
    }
    if (typeof obj.errors === 'string' && obj.errors.trim()) {
      out.push({ label: 'Lỗi AI phát hiện', text: obj.errors.trim() })
    }
    if (typeof obj.tips === 'string' && obj.tips.trim()) {
      out.push({ label: 'Gợi ý AI', text: obj.tips.trim() })
    }
    if (out.length > 0) return out
    const serialized = JSON.stringify(raw, null, 2)
    return serialized && serialized !== '{}' ? [{ text: serialized }] : []
  }
  return []
}

export function GradingAiPanel({
  aiScore,
  aiFeedback,
  maxScore,
  onGenerateAi,
  isGeneratingAi = false,
  aiError,
  onApplyAi,
  appliedNotice,
}: GradingAiPanelProps): ReactElement | null {
  const lines = formatAiFeedbackLines(aiFeedback)
  const hasSuggestion = aiScore != null || lines.length > 0
  if (!hasSuggestion && !onGenerateAi) return null

  return (
    <section
      aria-label="Gợi ý tham khảo từ AI"
      className="rounded-xl border border-indigo-200 bg-indigo-50 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-indigo-800 uppercase">
          <Sparkles className="size-3.5" aria-hidden="true" />
          Gợi ý AI (tham khảo)
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {typeof aiScore === 'number' && (
            <span className="rounded-md bg-white px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200">
              Điểm AI đề xuất: {aiScore}/{maxScore}
            </span>
          )}
          {hasSuggestion && onApplyAi && (
            <button
              type="button"
              onClick={onApplyAi}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-indigo-300 bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <Check className="size-3.5" aria-hidden="true" />
              Áp dụng vào phiếu chấm
            </button>
          )}
          {onGenerateAi && (
            <button
              type="button"
              onClick={onGenerateAi}
              disabled={isGeneratingAi}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isGeneratingAi ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="size-3.5" aria-hidden="true" />
              )}
              {hasSuggestion ? 'Chấm lại bằng AI' : 'Chấm gợi ý AI'}
            </button>
          )}
        </div>
      </div>

      {aiError && (
        <p
          role="alert"
          className="mt-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
        >
          {aiError}
        </p>
      )}

      {appliedNotice && (
        <p className="mt-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          {appliedNotice}
        </p>
      )}

      {lines.length > 0 ? (
        <div className="mt-2.5 space-y-2 text-sm text-indigo-950">
          {lines.map((item, idx) => (
            <div key={idx} className="rounded-lg bg-white p-3 ring-1 ring-indigo-100">
              {item.label && (
                <p className="mb-1 text-xs font-semibold text-indigo-700">{item.label}</p>
              )}
              <p className="whitespace-pre-wrap">{item.text}</p>
            </div>
          ))}
        </div>
      ) : (
        onGenerateAi && (
          <p className="mt-2.5 text-xs text-indigo-800/80">
            Bấm &ldquo;Chấm gợi ý AI&rdquo; để AI phân tích nhanh bài làm và gợi ý điểm tham khảo.
          </p>
        )
      )}
    </section>
  )
}
