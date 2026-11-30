'use client'

import { ArrowLeft, FileText, Mic, Play, Square, Volume2 } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useMemo, useRef, useState } from 'react'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { useSiteConfig } from '@/providers/site-config-provider'
import type { SpeakingAnswer, SpeakingAttempt } from '@/types/speaking'

interface SpeakingPreviewProps {
  attempt: SpeakingAttempt
  answers?: Record<string, SpeakingAnswer>
  onBack?: () => void
}

function AvatarFrame(): React.ReactElement {
  const { config, resolveAsset } = useSiteConfig()
  const frameSrc = resolveAsset(
    config.globalAssets.resultFrame,
    DEFAULT_SITE_CONFIG_CLIENT.globalAssets.resultFrame ?? '',
  )
  return <Image src={frameSrc} alt="" fill unoptimized className="object-contain" />
}

const OOPS =
  'Oops bạn ơi! Bạn quên trả lời câu hỏi này rồi nè. Lần làm bài tiếp theo bạn hãy trả lời hoặc kiểm tra lại mic và đảm bảo ghi âm tốt câu hỏi để có thể xem lại bài làm nhé!'

function AnswerSummary({ answer }: { answer?: SpeakingAnswer }): React.ReactElement {
  if (!answer?.answered) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3">
        <p className="text-sm leading-relaxed text-red-500">{OOPS}</p>
      </div>
    )
  }
  return (
    <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3">
      <div className="flex items-center gap-3">
        <span className="bg-semantic-success flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white">
          <Play className="h-4 w-4 fill-current" aria-hidden />
        </span>
        <div className="text-sm">
          <p className="font-bold text-emerald-700">{answer.detail ?? 'Bạn đã trả lời câu hỏi'}</p>
          {answer.duration !== undefined ? (
            <p className="text-xs text-emerald-600">Đã ghi âm · {answer.duration}s</p>
          ) : null}
        </div>
      </div>
      {/* Nghe lại bản ghi âm thật nếu có audio đã lưu. */}
      {answer.blobUrl ? <audio controls src={answer.blobUrl} className="mt-2 h-11 w-full" /> : null}
    </div>
  )
}

function resolveSpeakingLevelBadge(testTitle: string, testName?: string): string {
  const combined = `${testTitle} ${testName ?? ''}`.toUpperCase()
  if (combined.includes('STARTERS')) return 'STARTERS'
  if (combined.includes('MOVERS')) return 'MOVERS'
  if (combined.includes('FLYERS')) return 'FLYERS'
  if (combined.includes('TOEFL')) return 'TOEFL'
  return 'SPEAKING'
}

/** Trang chi tiết đáp án sau khi nộp bài Nói. */
export function SpeakingPreview({
  attempt,
  answers = {},
  onBack,
}: SpeakingPreviewProps): React.ReactElement {
  const { config } = useSiteConfig()
  const siteName = config.siteInfo.siteName.trim() || 'Luyện Thi Ảo'
  const levelBadge = resolveSpeakingLevelBadge(attempt.testTitle, attempt.testName)

  const playlistUrls = useMemo(
    () =>
      attempt.parts
        .flatMap((part) => part.questions)
        .map((q) => answers[q.id]?.blobUrl)
        .filter((url): url is string => Boolean(url)),
    [attempt.parts, answers],
  )
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [playingAll, setPlayingAll] = useState(false)
  const [replayNotice, setReplayNotice] = useState<string | null>(null)

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.onended = null
      audioRef.current = null
    }
    setPlayingAll(false)
  }

  useEffect(() => stopPlayback, [])

  const handleReplayAll = () => {
    if (playingAll) {
      stopPlayback()
      return
    }
    if (playlistUrls.length === 0) {
      setReplayNotice('Bài làm này chưa có bản thu âm nào.')
      return
    }
    setReplayNotice(null)
    setPlayingAll(true)

    const playAt = (idx: number) => {
      const url = playlistUrls[idx]
      if (!url) {
        stopPlayback()
        return
      }
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended = () => playAt(idx + 1)
      audio.onerror = () => playAt(idx + 1)
      void audio.play().catch(() => {
        stopPlayback()
        setReplayNotice('Trình duyệt không phát được bản thu âm. Vui lòng bấm Play ở từng câu.')
      })
    }
    playAt(0)
  }

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-slate-100">
      <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 shadow-sm print:hidden">
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200"
          aria-label="Quay lại"
        >
          <ArrowLeft className="h-5 w-5 text-slate-600" />
        </button>
        <p className="font-bold text-slate-800">Kết quả bài nói</p>
        <button
          type="button"
          onClick={() => window.print()}
          aria-label="Report — In báo cáo"
          className="flex cursor-pointer items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-700"
        >
          <FileText className="h-4 w-4" aria-hidden />
          Report
        </button>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-6">
        <section className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-sm">
          {levelBadge === 'STARTERS' ? (
            <Image
              src="/clone-assets/media/STARTERS.374b914a.png"
              alt="STARTERS logo"
              width={52}
              height={52}
              className="object-contain"
            />
          ) : (
            <span className="inline-flex h-13 min-w-13 items-center justify-center rounded-2xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-black tracking-wider text-indigo-700">
              {levelBadge}
            </span>
          )}
          <div className="flex-1">
            <h1 className="text-lg font-black text-slate-900">{attempt.testTitle}</h1>
            <p className="text-sm text-slate-500">
              {attempt.userName} · {siteName} ID: {attempt.flyerId}
            </p>
          </div>
          <div className="relative h-16 w-16">
            <AvatarFrame />
            <span className="absolute inset-0 flex items-center justify-center text-3xl">👦</span>
          </div>
        </section>

        <h2 className="mt-8 text-center text-lg font-black tracking-wide text-purple-700">
          CHI TIẾT ĐÁP ÁN - CÂU TRẢ LỜI
        </h2>

        {attempt.parts.map((part) => (
          <section key={part.id} className="mt-8">
            <div className="flex items-center gap-2">
              <span className="bg-brand-primary rounded-md px-2.5 py-1 text-xs font-black text-white uppercase">
                {part.indexLabel}
              </span>
              <h3 className="font-bold text-slate-800">{part.title}</h3>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              {part.questions.map((q, i) => (
                <article key={q.id} className="rounded-3xl bg-white p-4 shadow-sm">
                  <p className="text-xs font-bold text-slate-400 uppercase">Câu hỏi {i + 1}</p>
                  <div className="mt-2 flex items-center gap-2 text-slate-700">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-100">
                      <Volume2 className="h-4 w-4 text-purple-700" aria-hidden />
                    </span>
                    <span className="font-medium">{q.text}</span>
                  </div>
                  <div className="mt-3">
                    <AnswerSummary answer={answers[q.id]} />
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}

        <div className="mt-8 flex flex-col items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleReplayAll}
            className="flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-purple-700 px-10 py-3 text-sm font-black tracking-wide text-white uppercase shadow-lg transition-transform hover:scale-105"
          >
            {playingAll ? (
              <Square className="h-4 w-4 fill-current" aria-hidden />
            ) : (
              <Mic className="h-4 w-4" aria-hidden />
            )}
            {playingAll ? 'Dừng nghe lại' : 'Nghe lại bài nói'}
          </button>
          {replayNotice && (
            <p className="text-xs font-medium text-slate-600">{replayNotice}</p>
          )}
        </div>
      </main>
    </div>
  )
}
