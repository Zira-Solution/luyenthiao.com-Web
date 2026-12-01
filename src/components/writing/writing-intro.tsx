'use client'

import { LayoutGrid, Timer, Upload, type LucideIcon } from 'lucide-react'
import Image from 'next/image'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { useSiteConfig } from '@/providers/site-config-provider'
import type { WritingTest } from '@/types/writing'

interface WritingIntroProps {
  test: WritingTest
  onStart: () => void
  onBack?: () => void
}

const INSTRUCTIONS: { icon: LucideIcon; text: string }[] = [
  {
    icon: LayoutGrid,
    text: 'Bài thi được chia thành 1 phần. Tên của mỗi phần được đề cập trên đầu trang.',
  },
  {
    icon: Timer,
    text: 'Bộ đếm thời gian hoạt động để nhắc thí sinh biết thời gian còn lại của bài thi.',
  },
  {
    icon: Upload,
    text: 'Thí sinh Nộp bài khi đã hoàn thành bài thi. Thí sinh đảm bảo đã hoàn thành hết các câu hỏi khi nộp bài.',
  },
]

function IntroItem({ icon: Icon, text }: { icon: LucideIcon; text: string }): React.ReactElement {
  return (
    <li className="flex items-start gap-3 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100">
        <Icon className="h-5 w-5 text-sky-700" />
      </span>
      <p className="text-sm leading-relaxed text-slate-700">{text}</p>
    </li>
  )
}

/** Màn chờ giới thiệu trước khi bắt đầu bài thi Viết (nút "Bước tiếp theo"). */
export function WritingIntro({ test, onStart, onBack }: WritingIntroProps): React.ReactElement {
  const { config, resolveAsset } = useSiteConfig()
  const aiBrandName = config.siteInfo.aiBrandName.trim() || 'Luyện Thi Ảo AI'
  const bgSrc = resolveAsset(
    config.globalAssets.background,
    DEFAULT_SITE_CONFIG_CLIENT.globalAssets.background ?? '',
  )
  const arrowLeftSrc = resolveAsset(
    config.writingAssets.arrowLeft,
    DEFAULT_SITE_CONFIG_CLIENT.writingAssets.arrowLeft ?? '',
  )
  return (
    <div className="bg-page-bg relative flex min-h-[100dvh] w-full items-center justify-center overflow-y-auto px-4 py-10">
      <Image
        src={bgSrc}
        alt=""
        fill
        priority
        unoptimized
        className="pointer-events-none object-cover opacity-80"
      />

      <div className="relative z-10 w-full max-w-[720px] rounded-[36px] border-4 border-teal-400/80 bg-white p-8 shadow-2xl">
        <button
          type="button"
          onClick={onBack}
          aria-label="Quay lại"
          className="absolute top-5 left-5 flex h-11 w-11 cursor-pointer items-center justify-center rounded-2xl bg-white shadow-md transition-transform hover:scale-105 active:scale-95"
        >
          <Image
            src={arrowLeftSrc}
            alt=""
            width={22}
            height={14}
            unoptimized
            className="object-contain"
          />
        </button>

        <div className="flex flex-col items-center text-center">
          <span className="rounded-full bg-gradient-to-r from-purple-600 to-fuchsia-600 px-5 py-1.5 text-xs font-black tracking-wider text-white uppercase shadow">
            {test.name}
          </span>
          <h1 className="mt-3 text-3xl font-black tracking-wide text-slate-900">Bài thi viết</h1>
        </div>

        <ul className="mt-6 flex flex-col gap-4">
          {INSTRUCTIONS.map((item) => (
            <IntroItem key={item.text} icon={item.icon} text={item.text} />
          ))}
        </ul>

        <div className="mt-6 rounded-2xl bg-sky-50 px-4 py-3 text-sm leading-relaxed text-slate-700">
          <p className="font-semibold text-slate-800">
            Bài viết sẽ được gửi lên hệ thống để giáo viên chấm điểm chi tiết sau khi nộp bài.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Gợi ý từ {aiBrandName} sẽ hiển thị kèm trên trang chấm bài khi hệ thống bật hỗ trợ AI.
          </p>
        </div>

        <div className="mt-8 flex flex-col items-center">
          <button
            type="button"
            onClick={onStart}
            className="cursor-pointer rounded-full bg-gradient-to-b from-purple-500 to-purple-700 px-14 py-4 text-base font-black tracking-widest text-white uppercase shadow-xl ring-4 ring-purple-300/50 transition-transform hover:scale-105 active:scale-95"
          >
            Bước tiếp theo
          </button>
        </div>
      </div>
    </div>
  )
}
