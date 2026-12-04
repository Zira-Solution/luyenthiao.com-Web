import type { Exam, ExamPart } from '@/lib/exam'

export interface ValidationIssue {
  key: string
  kind: ExamPart['kind'] | null
  message: string
  severity?: 'error' | 'warning'
}

const nonEmpty = (v: string | null | undefined): string | null =>
  !v || !v.trim() ? 'bắt buộc' : null

export function validateExam(exam: Exam): ValidationIssue[] {
  const issues: ValidationIssue[] = []

  if (nonEmpty(exam.name))
    issues.push({ key: 'exam.name', kind: null, message: 'Tên đề thi bắt buộc.' })
  if (nonEmpty(exam.levelName))
    issues.push({ key: 'exam.levelName', kind: null, message: 'Tên cấp độ bắt buộc.' })
  if (nonEmpty(exam.levelSlug))
    issues.push({ key: 'exam.levelSlug', kind: null, message: 'Slug cấp độ bắt buộc.' })
  if (exam.structures.length === 0)
    issues.push({
      key: 'exam.structures',
      kind: null,
      message: 'Đề thi cần ít nhất một cấu trúc.',
    })

  exam.structures.forEach((s, si) => {
    if (nonEmpty(s.name))
      issues.push({
        key: `s${si}.name`,
        kind: null,
        message: `Cấu trúc "${s.name || si + 1}": thiếu tên cấu trúc.`,
      })
    if (s.minutes <= 0)
      issues.push({
        key: `s${si}.minutes`,
        kind: null,
        message: `Cấu trúc "${s.name || si + 1}": thời gian phải lớn hơn 0.`,
      })
    if (s.parts.length === 0)
      issues.push({
        key: `s${si}.parts`,
        kind: null,
        message: `Cấu trúc "${s.name || si + 1}": chưa có phần nào.`,
      })

    s.parts.forEach((p) => {
      const partLabel = p.title || 'phần chưa đặt tên'
      if (nonEmpty(p.title))
        issues.push({
          key: `${p.id}.title`,
          kind: p.kind,
          message: `Phần "${partLabel}": thiếu tiêu đề.`,
        })

      if (p.kind === 'write') {
        if (!p.prompt || nonEmpty(p.prompt.instruction)) {
          issues.push({
            key: `${p.id}.prompt`,
            kind: p.kind,
            message: `Phần "${partLabel}": thiếu hướng dẫn đề bài viết.`,
          })
        }
        if (typeof p.maxScore === 'number' && p.maxScore <= 0) {
          issues.push({
            key: `${p.id}.maxScore`,
            kind: p.kind,
            message: `Phần "${partLabel}": điểm tối đa phải lớn hơn 0.`,
          })
        }
        return
      }

      if (p.kind === 'speak') {
        if (!p.speakKind) {
          issues.push({
            key: `${p.id}.speakKind`,
            kind: p.kind,
            message: `Phần "${partLabel}": chưa chọn kiểu bài nói.`,
          })
        }
        if (!p.speakQuestions || p.speakQuestions.length === 0) {
          issues.push({
            key: `${p.id}.speakQuestions`,
            kind: p.kind,
            message: `Phần "${partLabel}": chưa có câu hỏi nói nào.`,
          })
        }
        if (typeof p.maxScore === 'number' && p.maxScore <= 0) {
          issues.push({
            key: `${p.id}.maxScore`,
            kind: p.kind,
            message: `Phần "${partLabel}": điểm tối đa phải lớn hơn 0.`,
          })
        }
        return
      }

      if (p.kind === 'gapfill' || p.kind === 'multichoice') {
        if (nonEmpty(p.imageUrl))
          issues.push({
            key: `${p.id}.image`,
            kind: p.kind,
            severity: 'warning',
            message: `Phần "${partLabel}": thiếu ảnh nền.`,
          })
      }
      if (p.kind === 'dragdrop' || p.kind === 'matching') {
        if (nonEmpty(p.audioUrl))
          issues.push({
            key: `${p.id}.audio`,
            kind: p.kind,
            severity: 'warning',
            message: `Phần "${partLabel}": thiếu audio.`,
          })
      }

      const qs = p.questions
      if (qs.length === 0) {
        issues.push({
          key: `${p.id}.questions`,
          kind: p.kind,
          message: `Phần "${partLabel}": chưa có câu hỏi.`,
        })
        return
      }

      if (p.kind === 'multichoice') {
        qs.forEach((q, qi) => {
          if (q.isExample) return
          const qNum = qi + 1
          if (q.details.length < 2) {
            issues.push({
              key: `${p.id}.q_${q.id}.details`,
              kind: p.kind,
              message: `Phần "${partLabel}": câu #${qNum} cần ít nhất 2 lựa chọn.`,
            })
          }
          const labels = q.details.map((d) => d.label)
          if (!q.correctLabel || !labels.includes(q.correctLabel)) {
            issues.push({
              key: `${p.id}.q_${q.id}.correctLabel`,
              kind: p.kind,
              message: `Phần "${partLabel}": câu #${qNum} chưa chọn đáp án đúng.`,
            })
          }
        })
      }

      if (p.kind === 'gapfill') {
        qs.forEach((q, qi) => {
          if (q.isExample) return
          const qNum = qi + 1
          const prompt = q.promptHtml ?? ''
          const referenced = Array.from(
            new Set(Array.from(prompt.matchAll(/\{\{(\d+)\}\}/g), (m) => m[1] as string)),
          )
          const labelSet = new Set(q.details.map((d) => d.label))
          const missingMarkers = referenced.filter((n) => !labelSet.has(n))
          if (missingMarkers.length > 0) {
            issues.push({
              key: `${p.id}.q_${q.id}.markers`,
              kind: p.kind,
              message: `Phần "${partLabel}": câu #${qNum} thiếu ô trống cho ${missingMarkers.map((n) => `{{${n}}}`).join(', ')}.`,
            })
          }
          if (q.details.length === 0) {
            issues.push({
              key: `${p.id}.q_${q.id}.details`,
              kind: p.kind,
              message: `Phần "${partLabel}": câu #${qNum} chưa có ô trống nào.`,
            })
            return
          }
          q.details.forEach((d, di) => {
            const hasAns = (d.correctAnswers ?? []).some((a) => a.trim().length > 0)
            if (!hasAns) {
              issues.push({
                key: `${p.id}.d_${d.id}`,
                kind: p.kind,
                message: `Phần "${partLabel}": ô #${d.label || di + 1} chưa có đáp án đúng.`,
              })
            }
          })
        })
      }

      if (p.kind === 'dragdrop' || p.kind === 'matching') {
        const main = qs.find((q) => !q.isExample) ?? qs[0]
        const choices = (main?.choices ?? []).map((c) => c.label)
        if (choices.length === 0)
          issues.push({
            key: `${p.id}.choices`,
            kind: p.kind,
            message: `Phần "${partLabel}": các thẻ chưa khai báo đáp án.`,
          })
        main?.details.forEach((d) => {
          const has = (d.correctAnswers ?? []).some((a) => choices.includes(a))
          if (!has)
            issues.push({
              key: `${p.id}.d_${d.id}`,
              kind: p.kind,
              message: `Phần "${partLabel}": ô "${d.label}" chưa chọn đáp án đúng.`,
            })
        })
      }
    })
  })

  return issues
}
