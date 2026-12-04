'use client'

import { Clock, Eye, FileText, Mic, PenLine } from 'lucide-react'
import { type ReactElement } from 'react'

import { SafeHtml } from '@/components/common'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui'
import type { Exam } from '@/types/exam'

export function ExamPreviewDialog({
  exam,
  open,
  onOpenChange,
}: {
  exam: Exam | null
  open: boolean
  onOpenChange: (open: boolean) => void
}): ReactElement {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-4xl overflow-y-auto border-slate-200 bg-white text-slate-900">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Eye className="size-5 text-indigo-600" aria-hidden="true" />
            Xem thử giao diện học viên: {exam?.name || '(Chưa đặt tên)'}
          </DialogTitle>
          <p className="text-xs text-slate-500">
            Chế độ xem trước toàn bộ cấu trúc, câu hỏi và bài đọc/nghe giống như học viên sẽ thấy (đã ẩn đáp án chuẩn).
          </p>
        </DialogHeader>

        {exam ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-2.5 text-xs">
              <span className="rounded-full bg-white px-2.5 py-0.5 font-bold text-indigo-700">
                {exam.levelName || exam.levelSlug || 'Chưa gắn hành tinh'}
              </span>
              <span className="text-slate-600">
                {exam.structures.length} phần cấu trúc · Trạng thái:{' '}
                <strong>{exam.status === 'DRAFT' ? 'Bản nháp (Draft)' : 'Đã xuất bản'}</strong>
              </span>
            </div>

            {exam.structures.map((struct, sIdx) => (
              <section
                key={struct.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/50"
              >
                <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <FileText className="size-4 text-blue-600" />
                    Phần {sIdx + 1}: {struct.name}
                  </h3>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Clock className="size-3.5" />
                    {struct.minutes} phút
                  </span>
                </div>

                <div className="space-y-4 p-4">
                  {struct.parts.map((part, pIdx) => (
                    <div
                      key={part.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-bold tracking-wide text-slate-800 uppercase">
                          Part {pIdx + 1}: {part.title || part.kind}
                        </h4>
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                          {part.kind}
                        </span>
                      </div>

                      {part.audioUrl && (
                        <audio controls src={part.audioUrl} className="mb-3 w-full max-w-md" />
                      )}
                      {part.imageUrl && (
                        <img
                          src={part.imageUrl}
                          alt={part.title}
                          className="mb-3 max-h-56 rounded-lg border border-slate-200 object-contain"
                        />
                      )}
                      {part.extraHtml && (
                        <SafeHtml
                          html={part.extraHtml}
                          className="prose prose-sm mb-3 max-w-none rounded-lg bg-slate-50 p-3 text-slate-700"
                        />
                      )}

                      {part.kind === 'write' && part.prompt && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs text-slate-800">
                          <p className="mb-1 flex items-center gap-1.5 font-bold text-amber-800">
                            <PenLine className="size-3.5" />
                            Đề bài Viết: {part.prompt.title}
                          </p>
                          <p>{part.prompt.instruction}</p>
                        </div>
                      )}

                      {part.kind === 'speak' && part.speakQuestions && (
                        <div className="space-y-2">
                          {part.speakQuestions.map((sq, qIdx) => (
                            <div
                              key={sq.id}
                              className="flex items-start gap-2 rounded-lg border border-purple-100 bg-purple-50/50 p-2.5 text-xs text-slate-800"
                            >
                              <Mic className="mt-0.5 size-3.5 shrink-0 text-purple-600" />
                              <span>
                                Câu {qIdx + 1}: {sq.text || sq.prompt}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {part.questions.length > 0 && (
                        <div className="mt-2 space-y-2">
                          {part.questions.map((q, qIdx) => (
                            <div
                              key={q.id}
                              className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs text-slate-800"
                            >
                              <p className="font-semibold">
                                {q.isExample ? '[Ví dụ] ' : `Câu ${qIdx + 1}: `}
                                {q.title || 'Câu hỏi tương tác'}
                              </p>
                              {q.promptHtml && <SafeHtml html={q.promptHtml} className="mt-1" />}
                              {q.details.length > 0 && (
                                <ul className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
                                  {q.details.map((d) => (
                                    <li
                                      key={d.id}
                                      className="rounded border border-slate-200 bg-white px-2.5 py-1 text-slate-700"
                                    >
                                      {d.label ? `${d.label}. ` : ''}
                                      {d.text || (d.imageUrl ? '[Hình ảnh]' : 'Ô trả lời')}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
