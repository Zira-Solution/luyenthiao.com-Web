'use client'

import { BookMarked, Lightbulb, Search, Sparkles } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useMemo, useState } from 'react'

import { usePublicGrammar } from '@/hooks/use-grammar'
import { LEVEL_OPTIONS, levelLabel } from '@/lib/level-label'
import { cn } from '@/lib/utils'

const EXTRA_GRAMMAR_LEVELS = [{ value: 'ielts', label: 'IELTS' }]

export function GrammarLibraryView(): React.ReactElement {
  const t = useTranslations('Notebook')
  const [searchInput, setSearchInput] = useState('')
  const [debouncedQ, setDebouncedQ] = useState('')
  const [levelFilter, setLevelFilter] = useState('ALL')
  const [expandedId, setExpandedId] = useState<number | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(searchInput), 250)
    return () => clearTimeout(timer)
  }, [searchInput])

  const {
    data: topics = [],
    isPending,
    error,
    refetch,
  } = usePublicGrammar({
    q: debouncedQ,
    level: levelFilter,
  })

  const levelOptions = useMemo(() => {
    const base = [...LEVEL_OPTIONS]
    for (const extra of EXTRA_GRAMMAR_LEVELS) {
      if (!base.some((o) => o.value === extra.value)) {
        base.push(extra)
      }
    }
    return base
  }, [])

  const formatGrammarLevel = (slug: string): string => {
    if (slug.toLowerCase() === 'ielts') return 'IELTS'
    return levelLabel(slug)
  }

  return (
    <div className="text-shadow-game-title flex w-full max-w-4xl flex-col items-center">
      {/* Search & level filter */}
      <div className="bg-ranking-table-bg border-ranking-table-border mb-6 flex w-full flex-col items-center gap-4 rounded-[2rem] border-3 p-5 shadow-[0_15px_30px_rgba(0,0,0,0.4)] backdrop-blur-sm sm:flex-row">
        <div className="bg-game-input-focus-shadow border-ranking-table-border flex w-full flex-1 items-center rounded-xl border-2 px-4 py-3 shadow-inner transition-all focus-within:border-blue-400">
          <Search className="mr-2 h-5 w-5 shrink-0 text-blue-300" />
          <input
            type="search"
            aria-label={t('grammarSearchAria')}
            placeholder={t('grammarSearchPlaceholder')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full border-none bg-transparent text-sm font-semibold text-white outline-none placeholder:text-blue-300/40"
          />
        </div>

        <div className="relative w-full sm:w-56">
          <select
            aria-label={t('filterLevelAria')}
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="bg-game-input-focus-shadow hover:bg-game-input-hover-bg border-ranking-table-border w-full cursor-pointer appearance-none rounded-xl border-2 px-4 py-3 text-sm font-semibold text-white shadow-inner outline-none focus:border-blue-400"
          >
            <option value="ALL" className="bg-dropdown-bg text-white">
              {t('allLevels')}
            </option>
            {levelOptions.map((o) => (
              <option key={o.value} value={o.value} className="bg-dropdown-bg text-white">
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isPending ? (
        <div className="grid w-full grid-cols-1 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="bg-ranking-table-bg border-ranking-table-border h-36 animate-pulse rounded-[1.8rem] border-2"
            />
          ))}
        </div>
      ) : error ? (
        <div className="bg-ranking-table-bg border-ranking-table-border w-full rounded-[2rem] border-3 p-8 text-center">
          <p className="mb-4 text-sm font-black tracking-wider text-rose-200">
            {error instanceof Error ? error.message : t('genericError')}
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="bg-topbar-blue-bg/80 hover:bg-topbar-blue-hover cursor-pointer rounded-2xl border-2 border-blue-500/30 px-4 py-2 text-xs font-black tracking-wider text-white uppercase transition-all active:translate-y-[2px]"
          >
            {t('retry')}
          </button>
        </div>
      ) : topics.length === 0 ? (
        <div className="bg-ranking-table-bg border-ranking-table-border w-full rounded-[2rem] border-3 p-8 text-center">
          <p className="text-base font-black text-white">{t('grammarEmptyTitle')}</p>
          <p className="mt-2 text-xs font-semibold text-blue-200/80">{t('grammarEmptyHint')}</p>
        </div>
      ) : (
        <div className="grid w-full grid-cols-1 gap-4">
          {topics.map((topic, index) => {
            const isOpen = expandedId === topic.id || (expandedId === null && index === 0)
            return (
              <article
                key={topic.id}
                className="bg-ranking-table-bg border-ranking-table-border overflow-hidden rounded-[1.8rem] border-3 shadow-[0_12px_28px_rgba(0,0,0,0.35)] backdrop-blur-sm transition-colors"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedId(isOpen && expandedId === topic.id ? -1 : topic.id)}
                  className="flex w-full cursor-pointer items-start justify-between gap-4 p-5 text-left transition hover:bg-white/5 sm:p-6"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/20 px-2.5 py-0.5 text-[10px] font-black tracking-wider text-sky-200 uppercase">
                        <BookMarked className="h-3 w-3" aria-hidden />
                        {formatGrammarLevel(topic.level)}
                      </span>
                      <h3 className="font-heading text-base font-black text-white sm:text-lg">
                        {topic.title}
                      </h3>
                    </div>
                    {topic.summary && (
                      <p className="text-xs font-semibold text-blue-100/85 sm:text-sm">
                        {topic.summary}
                      </p>
                    )}
                    {topic.formula && (
                      <div className="inline-block rounded-xl border border-amber-300/40 bg-amber-500/15 px-3 py-1.5 font-mono text-xs font-bold text-amber-200 sm:text-sm">
                        {topic.formula}
                      </div>
                    )}
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-black text-white/90',
                    )}
                  >
                    {isOpen ? t('grammarCollapse') : t('grammarExpand')}
                  </span>
                </button>

                {isOpen && (
                  <div className="space-y-4 border-t border-white/10 bg-slate-950/35 px-5 pt-4 pb-5 sm:px-6">
                    <div>
                      <p className="mb-1 text-[11px] font-black tracking-wider text-amber-300 uppercase">
                        {t('grammarExplanationLabel')}
                      </p>
                      <p className="text-xs leading-relaxed font-medium whitespace-pre-line text-white/90 sm:text-sm">
                        {topic.explanation}
                      </p>
                    </div>

                    {topic.examples.length > 0 && (
                      <div className="space-y-2">
                        <p className="flex items-center gap-1.5 text-[11px] font-black tracking-wider text-sky-300 uppercase">
                          <Sparkles className="h-3.5 w-3.5" aria-hidden />
                          <span>{t('grammarExamplesLabel')}</span>
                        </p>
                        <ul className="space-y-2">
                          {topic.examples.map((ex, i) => (
                            <li
                              key={`${topic.id}-ex-${i}`}
                              className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs sm:text-sm"
                            >
                              {ex.en && <p className="font-bold text-white">{ex.en}</p>}
                              {ex.vi && <p className="mt-0.5 text-blue-200/90">{ex.vi}</p>}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {topic.tips && (
                      <div className="flex items-start gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-100 sm:text-sm">
                        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden />
                        <span>
                          <strong className="font-black text-amber-200">
                            {t('grammarTipsLabel')}{' '}
                          </strong>
                          {topic.tips}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
