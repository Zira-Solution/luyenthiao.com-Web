'use client'

import Image from 'next/image'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { useSiteConfig } from '@/providers/site-config-provider'

interface SpeakingIntroProps {
  name: string
  timeLabel?: string
  diamond?: number
  onStart: () => void
  onBack?: () => void
}

/** Một dòng hướng dẫn chung với icon (asset) thật. */
function GuidelineRow({
  src,
  alt,
  strong,
  text,
}: {
  src: string
  alt: string
  strong: string
  text: string
}): React.ReactElement {
  return (
    <li className="flex items-center gap-4 rounded-2xl border border-amber-200/60 bg-white px-5 py-4 shadow-sm">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center">
        <Image
          src={src}
          alt={alt}
          width={48}
          height={48}
          unoptimized
          className="h-12 w-12 object-contain"
        />
      </span>
      <span className="text-base font-semibold text-slate-700">
        <span className="font-black text-slate-900">{strong}</span> {text}
      </span>
    </li>
  )
}

/** Màn hướng dẫn chung trước khi bắt đầu ghi âm (copy + asset thật của Luyện Thi Ảo). */
export function SpeakingIntro({
  name,
  timeLabel,
  diamond,
  onStart,
  onBack,
}: SpeakingIntroProps): React.ReactElement {
  const { config, resolveAsset } = useSiteConfig()
  const sa = config.speakingAssets
  const da = DEFAULT_SITE_CONFIG_CLIENT.speakingAssets
  const bgSrc = resolveAsset(sa.background, da.background ?? '')
  const exitSrc = resolveAsset(sa.exitButton, da.exitButton ?? '')
  const timeBoxSrc = resolveAsset(sa.timeBox, da.timeBox ?? '')
  const soundSrc = resolveAsset(sa.soundIcon, da.soundIcon ?? '')
  const mixSrc = resolveAsset(sa.mixIcon, da.mixIcon ?? '')
  const bookSrc = resolveAsset(sa.bookIcon, da.bookIcon ?? '')
  const nextStepSrc = resolveAsset(sa.nextStepButton, da.nextStepButton ?? '')
  const diamondSrc = resolveAsset(
    config.globalAssets.diamondIcon,
    DEFAULT_SITE_CONFIG_CLIENT.globalAssets.diamondIcon ?? '',
  )
  const aiBrandName = config.siteInfo.aiBrandName.trim() || 'Luyện Thi Ảo AI'

  return (
    <div className="bg-page-bg relative flex min-h-[100dvh] w-full flex-col items-center overflow-y-auto px-4 py-6">
      <Image
        src={bgSrc}
        alt=""
        fill
        priority
        unoptimized
        className="pointer-events-none object-cover opacity-25"
      />

      {/* Header: TRỞ VỀ + timer + kim cương */}
      <header className="relative z-10 flex w-full max-w-4xl items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="Thoát"
          className="flex cursor-pointer items-center gap-1"
        >
          <Image
            src={exitSrc}
            alt=""
            width={112}
            height={46}
            unoptimized
            className="h-11 w-auto object-contain"
          />
        </button>
        {timeLabel?.trim() && (
          <div className="relative flex items-center justify-center">
            <Image
              src={timeBoxSrc}
              alt=""
              width={112}
              height={44}
              unoptimized
              className="h-11 w-auto object-contain"
            />
            <span className="absolute inset-0 flex items-center justify-center pl-4 text-xs font-black text-slate-800">
              {timeLabel}
            </span>
          </div>
        )}
      </header>

      <div className="relative z-10 mt-8 w-full max-w-[680px] flex-1">
        <div className="flex flex-col items-center text-center">
          <span className="rounded-2xl bg-[#e63a2e] px-5 py-1.5 text-sm font-black tracking-wider text-white uppercase shadow">
            {name}
          </span>
          <h1 className="mt-3 text-4xl font-black tracking-wide text-white drop-shadow">
            Bài thi Nói
          </h1>
          <p className="mt-2 text-sm font-bold tracking-widest text-amber-300 uppercase">
            Hướng dẫn chung
          </p>
        </div>

        <ul className="mt-7 flex flex-col gap-3">
          <GuidelineRow
            src={soundSrc}
            alt="Bật âm thanh"
            strong="BẬT ÂM THANH"
            text="khi làm bài"
          />
          <GuidelineRow src={mixSrc} alt="Tai nghe" strong="Kiểm tra TAI NGHE" text="THU ÂM" />
          <GuidelineRow
            src={bookSrc}
            alt="Hoàn thành tất cả"
            strong="HOÀN THÀNH TẤT CẢ"
            text="câu hỏi để nộp bài"
          />
        </ul>

        {/* Ghi chú chấm bài */}
        <div className="mt-5 rounded-2xl border-2 border-amber-300 bg-white px-5 py-3 text-center shadow-sm">
          <p className="text-sm font-semibold text-slate-700">
            Bài nói sẽ được gửi lên hệ thống để giáo viên chấm điểm sau khi nộp bài.
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Gợi ý từ {aiBrandName} sẽ hỗ trợ kèm trên trang chấm bài khi hệ thống bật AI.
          </p>
        </div>

        <div className="mt-8 flex flex-col items-center">
          <button
            type="button"
            onClick={onStart}
            className="flex cursor-pointer items-center gap-3 rounded-full bg-gradient-to-b from-[#ff7a2f] to-[#e8530a] px-14 py-4 text-lg font-black tracking-widest text-white uppercase shadow-xl ring-4 ring-orange-300/60 transition-transform hover:scale-105 active:scale-95"
          >
            <span>Bước tiếp theo</span>
            <Image
              src={nextStepSrc}
              alt=""
              width={30}
              height={22}
              unoptimized
              className="h-6 w-auto"
            />
          </button>
          <div className="mt-4 flex items-center gap-2">
            <Image
              src={diamondSrc}
              alt=""
              width={24}
              height={22}
              unoptimized
              className="h-6 w-auto"
            />
            <span className="text-sm font-bold text-amber-200">{diamond ?? 0}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
