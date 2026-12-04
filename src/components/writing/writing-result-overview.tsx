'use client'

import { CheckCircle2, Clock, Play, RotateCw, Sparkles } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { SupportInfoDialog } from '@/components/common/support-info-dialog'
import { useSiteConfig } from '@/providers/site-config-provider'
import type { WritingAttempt } from '@/types/writing'

interface WritingResultOverviewProps {
  attempt: WritingAttempt
  studentName?: string
  gradingStatus?: 'PENDING' | 'GRADED'
  onRetake: () => void
  onReview: () => void
  onNext: () => void
}

/** Trang kết quả sau khi nộp bài Viết (overview cập nhật điểm + trạng thái chấm). */
export function WritingResultOverview({
  attempt,
  studentName = 'HỌC VIÊN',
  gradingStatus,
  onRetake,
  onReview,
  onNext,
}: WritingResultOverviewProps): React.ReactElement {
  const [supportOpen, setSupportOpen] = useState(false)
  const { score, maxScore, headerTitle, badge, feedback } = attempt
  const resolvedStatus =
    gradingStatus ?? (badge === 'Chờ chấm' ? 'PENDING' : badge === 'Đã chấm' ? 'GRADED' : undefined)
  const isPending = resolvedStatus === 'PENDING'
  const isGraded = resolvedStatus === 'GRADED'
  const initial = (studentName.trim()[0] || 'H').toUpperCase()
  const { config, resolveAsset } = useSiteConfig()
  const aiBrandName = config.siteInfo.aiBrandName.trim() || 'Luyện Thi Ảo AI'
  const bgSrc = resolveAsset(
    config.globalAssets.background,
    DEFAULT_SITE_CONFIG_CLIENT.globalAssets.background ?? '',
  )
  const congratulationSrc = resolveAsset(
    config.writingAssets.congratulationImage,
    DEFAULT_SITE_CONFIG_CLIENT.writingAssets.congratulationImage ?? '',
  )

  return (
    <div className="bg-page-bg relative flex min-h-[100dvh] w-full flex-col items-center overflow-y-auto px-4 py-8">
      <Image
        src={bgSrc}
        alt=""
        fill
        priority
        unoptimized
        className="pointer-events-none object-cover opacity-80"
      />

      <div className="relative z-10 flex w-full max-w-3xl flex-col items-center text-center">
        {/* Hồ sơ thí sinh */}
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-b from-sky-300 to-blue-500 font-black text-white ring-2 ring-white/30">
            {initial}
          </span>
          <span className="text-lg font-black text-white">{studentName.toUpperCase()}</span>
        </div>

        {/* Ngữ cảnh chúc mừng */}
        <div className="mt-6 flex flex-col items-center">
          <Image
            src={congratulationSrc}
            alt="Chúc mừng"
            width={420}
            height={110}
            unoptimized
            className="object-contain drop-shadow-lg"
          />
          {isPending ? (
            <>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-400/20 px-4 py-1.5 text-xs font-black tracking-wider text-amber-200 uppercase">
                <Clock className="h-4 w-4" aria-hidden />
                Đang chờ giáo viên chấm điểm
              </div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-7xl leading-none font-black text-white/80 drop-shadow-[0_3px_0_rgba(0,0,0,0.6)]">
                  —
                </span>
                <span className="text-4xl font-black text-white/70">/{maxScore}</span>
              </div>
              <p className="mt-2 max-w-md text-xs font-medium text-white/85">
                Bài viết của bạn đã được lưu an toàn. Bạn có thể xem lại bài viết và bài mẫu trong khi chờ phản hồi từ giáo viên.
              </p>
              {(attempt.aiScore != null || attempt.aiFeedback) && (
                <div className="mt-4 w-full max-w-md rounded-2xl border border-indigo-200/40 bg-indigo-950/65 p-3.5 text-left text-white shadow-lg backdrop-blur">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-indigo-200">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden />
                      Gợi ý sơ bộ từ {aiBrandName}
                    </span>
                    {attempt.aiScore != null && (
                      <span className="rounded-full bg-indigo-500/40 px-2.5 py-0.5 text-white">
                        {attempt.aiScore}/{maxScore} điểm
                      </span>
                    )}
                  </div>
                  {attempt.aiFeedback?.comment && (
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-indigo-50">
                      {attempt.aiFeedback.comment}
                    </p>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              {isGraded ? (
                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/40 bg-emerald-400/20 px-4 py-1.5 text-xs font-black tracking-wider text-emerald-200 uppercase">
                  <CheckCircle2 className="h-4 w-4" aria-hidden />
                  Giáo viên đã chấm điểm
                </div>
              ) : (
                <p className="mt-4 text-sm font-semibold text-white/85">Bạn vừa đạt số điểm</p>
              )}

              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-8xl leading-none font-black text-white drop-shadow-[0_3px_0_rgba(0,0,0,0.6)]">
                  {score}
                </span>
                <span className="text-4xl font-black text-white/70">/{maxScore}</span>
              </div>

              {isGraded && feedback.comment && (
                <p className="mt-3 max-w-md rounded-2xl border border-white/15 bg-black/25 px-4 py-2.5 text-xs leading-relaxed text-white/95">
                  Nhận xét: {feedback.comment}
                </p>
              )}
            </>
          )}

          <div className="mt-4 rounded-full bg-black/20 px-5 py-2 text-xs font-bold tracking-widest text-white/90 uppercase">
            {badge} - Writing - {headerTitle}
          </div>
        </div>

        {/* Hành động */}
        <div className="mt-12 grid w-full grid-cols-1 items-center gap-5 sm:grid-cols-[1fr_1.4fr_1fr]">
          <ActionIcon
            icon={<RotateCw className="h-6 w-6" />}
            label="Làm lại bài"
            onClick={onRetake}
          />
          <button
            type="button"
            onClick={onReview}
            className="order-last w-full cursor-pointer rounded-2xl bg-gradient-to-b from-orange-400 to-orange-600 px-4 py-3 text-sm font-black tracking-widest text-white uppercase shadow-xl transition-transform hover:scale-[1.02] active:scale-95 sm:order-none"
          >
            Xem lại bài thi của bạn
          </button>
          <ActionIcon
            icon={<Play className="h-6 w-6 translate-x-0.5" />}
            label="Làm bài tiếp theo"
            onClick={onNext}
          />
        </div>
      </div>

      {/* Nút hỗ trợ trực tuyến */}
      <div className="fixed right-4 bottom-4 z-10 flex flex-col items-end">
        <button
          type="button"
          onClick={() => setSupportOpen(true)}
          className="mb-2 origin-bottom-right rotate-90 cursor-pointer rounded-t-lg bg-amber-400 px-2.5 py-1 text-[10px] font-black tracking-widest text-amber-900 uppercase shadow transition-colors hover:bg-amber-300"
        >
          Hỗ trợ trực tuyến
        </button>
      </div>
      <SupportInfoDialog open={supportOpen} onOpenChange={setSupportOpen} />
    </div>
  )
}

function ActionIcon({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactElement
  label: string
  onClick: () => void
}): React.ReactElement {
  return (
    <button type="button" onClick={onClick} className="group cursor-pointer">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b from-purple-500 to-purple-800 text-white shadow-lg transition-transform group-hover:scale-105">
        {icon}
      </span>
      <span className="mt-2 block text-xs font-black tracking-wider text-white uppercase">
        {label}
      </span>
    </button>
  )
}
