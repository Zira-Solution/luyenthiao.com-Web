'use client'

import { ArrowRight, ChevronLeft, Mic, PenLine, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState, type ReactElement } from 'react'

import { DEMO_SPEAKING_TEST_PATH, DEMO_WRITE_TEST_PATH, ROUTES } from '@/constants'
import { levelLabel } from '@/lib/level-label'
import { cn } from '@/lib/utils'
import type { Planet } from '@/schemas/planet'
import type { PublicExamSummary } from '@/schemas/student-exam'

interface SkillExamListViewProps {
  skill: 'writing' | 'speaking'
  exams: PublicExamSummary[] | null
  planets: Planet[]
}

export function SkillExamListView({
  skill,
  exams,
  planets,
}: SkillExamListViewProps): ReactElement {
  const isWriting = skill === 'writing'
  const basePath = isWriting ? '/write' : '/speaking'
  const demoHref = isWriting ? DEMO_WRITE_TEST_PATH : DEMO_SPEAKING_TEST_PATH
  const title = isWriting ? 'Danh Sách Đề Thi Writing' : 'Danh Sách Đề Thi Speaking'
  const subtitle = isWriting
    ? 'Luyện kỹ năng Viết theo từng cấp độ và gửi bài để giáo viên chấm chi tiết.'
    : 'Luyện kỹ năng Nói với phòng thu trực tiếp trên trình duyệt và nhận phản hồi từ giáo viên.'

  const [selectedLevel, setSelectedLevel] = useState<string>('all')

  const list = useMemo(() => exams ?? [], [exams])

  const levelFilters = useMemo(() => {
    const slugSet = new Set<string>()
    for (const exam of list) {
      if (exam.levelSlug) slugSet.add(exam.levelSlug)
    }
    const ordered: { slug: string; label: string }[] = []
    for (const planet of planets) {
      if (slugSet.has(planet.slug)) {
        ordered.push({ slug: planet.slug, label: planet.name })
        slugSet.delete(planet.slug)
      }
    }
    for (const slug of slugSet) {
      ordered.push({ slug, label: levelLabel(slug) })
    }
    return ordered
  }, [list, planets])

  const visibleExams = useMemo(
    () =>
      selectedLevel === 'all'
        ? list
        : list.filter((exam) => exam.levelSlug === selectedLevel),
    [list, selectedLevel],
  )

  return (
    <div className="z-10 mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-5 pb-[120px] md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={ROUTES.HOME}
          className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-blue-500/30 bg-topbar-blue-bg/80 px-4 py-2 text-xs font-black tracking-wider text-white uppercase transition hover:bg-topbar-blue-hover md:text-sm"
        >
          <ChevronLeft className="h-4 w-4 text-yellow-450" />
          <span>Quay lại</span>
        </Link>

        <Link
          href={demoHref}
          className="inline-flex items-center gap-2 rounded-2xl border-b-3 border-amber-600 bg-gradient-to-b from-amber-300 to-amber-500 px-4 py-2 text-xs font-black tracking-wider text-slate-950 uppercase shadow-lg transition hover:brightness-105 md:text-sm"
        >
          <Sparkles className="h-4 w-4" />
          <span>{isWriting ? 'Làm bài Viết thử ngay' : 'Làm bài Nói thử ngay'}</span>
        </Link>
      </div>

      <section className="rounded-[2rem] border-2 border-white/25 bg-gradient-to-br from-indigo-900/90 via-purple-900/85 to-slate-900/90 p-6 text-white shadow-2xl backdrop-blur md:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-300/40 bg-sky-400/20 px-3.5 py-1 text-xs font-black tracking-wider text-sky-100 uppercase">
          {isWriting ? <PenLine className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          <span>{isWriting ? 'Kỹ năng Writing' : 'Kỹ năng Speaking'}</span>
        </div>
        <h1 className="font-heading mt-3 text-3xl font-black tracking-wide uppercase drop-shadow md:text-4xl">
          {title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm font-medium text-indigo-100/90">{subtitle}</p>
      </section>

      {levelFilters.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedLevel('all')}
            aria-pressed={selectedLevel === 'all'}
            className={cn(
              'cursor-pointer rounded-full border px-4 py-1.5 text-xs font-black uppercase transition',
              selectedLevel === 'all'
                ? 'border-amber-300 bg-amber-400 text-slate-950 shadow'
                : 'border-white/20 bg-slate-900/75 text-blue-100 hover:bg-slate-800',
            )}
          >
            Tất cả ({list.length})
          </button>
          {levelFilters.map((f) => (
            <button
              key={f.slug}
              type="button"
              onClick={() => setSelectedLevel(f.slug)}
              aria-pressed={selectedLevel === f.slug}
              className={cn(
                'cursor-pointer rounded-full border px-4 py-1.5 text-xs font-black uppercase transition',
                selectedLevel === f.slug
                  ? 'border-amber-300 bg-amber-400 text-slate-950 shadow'
                  : 'border-white/20 bg-slate-900/75 text-blue-100 hover:bg-slate-800',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {exams === null ? (
        <div className="rounded-[2rem] border-2 border-white/20 bg-slate-900/80 p-8 text-center text-white shadow-xl backdrop-blur">
          <p className="text-sm font-bold text-blue-100">
            Tạm thời chưa tải được danh sách đề từ máy chủ. Bạn vẫn có thể luyện tập ngay với bài
            thi thử mẫu bên dưới.
          </p>
          <Link
            href={demoHref}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950 uppercase"
          >
            <span>{isWriting ? 'Mở bài Viết mẫu' : 'Mở bài Nói mẫu'}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : visibleExams.length === 0 ? (
        <div className="rounded-[2rem] border-2 border-white/20 bg-slate-900/80 p-8 text-center text-white shadow-xl backdrop-blur">
          <p className="text-sm font-bold text-blue-100">
            Chưa có đề {isWriting ? 'Writing' : 'Speaking'} chính thức trong mục này.
          </p>
          <Link
            href={demoHref}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-xs font-black text-slate-950 uppercase"
          >
            <span>{isWriting ? 'Thử bài Viết mẫu' : 'Thử bài Nói mẫu'}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleExams.map((exam) => (
            <Link
              key={exam.id}
              href={`${basePath}/${encodeURIComponent(exam.id)}`}
              className="group flex flex-col justify-between rounded-[1.75rem] border-2 border-white/20 bg-slate-900/85 p-5 text-white shadow-xl backdrop-blur transition hover:-translate-y-0.5 hover:border-amber-300/60"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-indigo-400/40 bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-indigo-200 uppercase">
                    {exam.levelName || levelLabel(exam.levelSlug || 'movers')}
                  </span>
                  {exam.order != null && (
                    <span className="text-[11px] font-bold text-blue-200/75">Đề #{exam.order}</span>
                  )}
                </div>
                <h2 className="font-heading mt-3 text-lg font-black text-white group-hover:text-amber-300">
                  {exam.name || (isWriting ? 'Bài thi Viết' : 'Bài thi Nói')}
                </h2>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3 text-xs font-black text-amber-300 uppercase">
                <span>Bắt đầu làm bài</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
