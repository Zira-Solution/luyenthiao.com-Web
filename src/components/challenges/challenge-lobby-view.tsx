'use client'

import { ArrowRight, History, PlusCircle, Swords, Trophy, Users } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef, useState } from 'react'

import { ChallengeCustomBackdrop } from './challenge-backdrop'

import { useChallengeHistory, usePublicExams } from '@/hooks'
import { getSharedChallengeSocket } from '@/lib/challenge-socket'
import {
  isSameChallengeLevel,
  levelLabel,
  normalizeChallengeLevelSlug,
} from '@/lib/level-label'
import { cn } from '@/lib/utils'
import type { Planet } from '@/schemas/planet'
import { useAuthStore } from '@/store/auth-store'

interface ChallengeLobbyViewProps {
  planets: Planet[]
  initialSlug?: string
}

const DEFAULT_LEVEL_OPTIONS = [
  'starters',
  'movers',
  'flyers',
  'ket',
  'pet',
  'toefl_primary',
  'toefl_junior',
  'ioe',
  'arabian',
  'melody',
  'time_kingdom',
]

function isObjectiveChallengeExam(skills: string[]): boolean {
  return (
    skills.length === 0 ||
    skills.some((s) => !['writing', 'speaking'].includes(s.toLowerCase()))
  )
}

export function ChallengeLobbyView({
  planets,
  initialSlug,
}: ChallengeLobbyViewProps): React.ReactElement {
  const t = useTranslations('Challenges.Lobby')
  const locale = useLocale()
  const router = useRouter()
  const authStatus = useAuthStore((s) => s.status)
  const accessToken = useAuthStore((s) => s.accessToken)
  const authed = authStatus === 'authenticated' && Boolean(accessToken)

  const levelChoices = useMemo(() => {
    const byCanonical = new Map<string, string>()
    const addSlug = (raw: string) => {
      if (!raw) return
      const canonical = normalizeChallengeLevelSlug(raw)
      if (!byCanonical.has(canonical)) byCanonical.set(canonical, canonical)
    }
    for (const p of planets) {
      if (p.slug) addSlug(p.slug)
    }
    for (const s of DEFAULT_LEVEL_OPTIONS) addSlug(s)
    return Array.from(byCanonical.values())
  }, [planets])

  const defaultLevel =
    initialSlug
      ? (levelChoices.find((slug) => isSameChallengeLevel(slug, initialSlug)) ??
        levelChoices[0] ??
        'starters')
      : (levelChoices[0] ?? 'starters')

  const [levelSlug, setLevelSlug] = useState(defaultLevel)
  const [selectedExamId, setSelectedExamId] = useState('')
  const [roomTitle, setRoomTitle] = useState(() => t('defaultRoomTitle'))
  const [maxPlayers, setMaxPlayers] = useState(4)
  const [joinCode, setJoinCode] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const socketRef = useRef<ReturnType<typeof getSharedChallengeSocket> | null>(null)
  const createCleanupRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    return () => {
      createCleanupRef.current?.()
    }
  }, [])

  const { data: allExams = [], isPending: examsLoading } = usePublicExams()
  const { data: history = [], isPending: historyLoading } = useChallengeHistory()

  const filteredExams = useMemo(
    () =>
      allExams.filter(
        (e) => isSameChallengeLevel(e.levelSlug, levelSlug) && isObjectiveChallengeExam(e.skills),
      ),
    [allExams, levelSlug],
  )

  const alternativeLevels = useMemo(() => {
    const seen = new Set<string>()
    for (const e of allExams) {
      if (
        e.levelSlug &&
        !isSameChallengeLevel(e.levelSlug, levelSlug) &&
        isObjectiveChallengeExam(e.skills)
      ) {
        seen.add(normalizeChallengeLevelSlug(e.levelSlug))
      }
    }
    return Array.from(seen)
  }, [allExams, levelSlug])

  const effectiveExamId =
    selectedExamId && filteredExams.some((e) => e.id === selectedExamId)
      ? selectedExamId
      : (filteredExams[0]?.id ?? '')

  const lobbyRedirectTarget = initialSlug
    ? `/challenges/${encodeURIComponent(initialSlug)}`
    : '/challenges'

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    if (!authed) {
      router.push(`/login?redirect=${encodeURIComponent(lobbyRedirectTarget)}`)
      return
    }
    if (!effectiveExamId) {
      setErrorMsg(t('noObjectiveExam'))
      return
    }

    createCleanupRef.current?.()
    setIsCreating(true)
    const socket = getSharedChallengeSocket(useAuthStore.getState().accessToken)
    socketRef.current = socket

    const emitCreate = () => {
      socket.emit('room:create', {
        levelSlug,
        examId: effectiveExamId,
        title: roomTitle.trim() || t('defaultRoomTitle'),
        maxPlayers,
      })
    }

    const cleanupCreate = () => {
      clearTimeout(timeout)
      detach()
      createCleanupRef.current = null
    }

    const onCreated = (payload: { code?: string }) => {
      cleanupCreate()
      setIsCreating(false)
      if (payload?.code) {
        router.push(`/challenges/room/${payload.code}`)
      }
    }

    const onRoomError = (payload: { message?: string }) => {
      cleanupCreate()
      setIsCreating(false)
      setErrorMsg(payload?.message || t('createRoomFailed'))
    }

    const onConnectError = () => {
      cleanupCreate()
      setIsCreating(false)
      setErrorMsg(t('socketConnectFailed'))
    }

    const detach = () => {
      socket.off('connect', emitCreate)
      socket.off('room:created', onCreated)
      socket.off('room:error', onRoomError)
      socket.off('connect_error', onConnectError)
    }

    const timeout = setTimeout(() => {
      cleanupCreate()
      setIsCreating(false)
      setErrorMsg(t('serverTimeout'))
    }, 8000)

    createCleanupRef.current = () => {
      clearTimeout(timeout)
      detach()
    }

    socket.on('room:created', onCreated)
    socket.on('room:error', onRoomError)
    socket.on('connect_error', onConnectError)
    if (socket.connected) {
      emitCreate()
    } else {
      socket.on('connect', emitCreate)
    }
  }

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    const cleaned = joinCode.trim().toUpperCase()
    if (!/^[A-Z0-9]{6}$/.test(cleaned)) {
      setErrorMsg(t('invalidJoinCode'))
      return
    }
    if (!authed) {
      router.push(`/login?redirect=${encodeURIComponent(`/challenges/room/${cleaned}`)}`)
      return
    }
    router.push(`/challenges/room/${cleaned}`)
  }

  return (
    <div className="relative isolate min-h-screen px-4 pt-8 pb-24 md:px-8 md:pt-10">
      <ChallengeCustomBackdrop assetKey="background" />
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Hero Header */}
        <section className="rounded-[2.2rem] border-2 border-white/25 bg-gradient-to-br from-indigo-900/90 via-purple-900/85 to-slate-900/90 p-6 text-white shadow-2xl backdrop-blur md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-400/20 px-3.5 py-1 text-xs font-black tracking-wider text-amber-200 uppercase">
                <Swords className="h-4 w-4" />
                <span>{t('arenaBadge')}</span>
              </div>
              <h1 className="font-heading mt-3 text-3xl font-black tracking-wide uppercase drop-shadow md:text-4xl">
                {t('heroTitle')}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm font-medium text-indigo-100/90">
                {t('heroSubtitle')}
              </p>
            </div>
            {!authed && (
              <Link
                href={`/login?redirect=${encodeURIComponent(lobbyRedirectTarget)}`}
                className="rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 px-5 py-3 text-sm font-black text-slate-950 uppercase shadow-lg hover:brightness-105"
              >
                {t('loginToCompete')}
              </Link>
            )}
          </div>
        </section>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-2xl border-2 border-rose-400/60 bg-rose-950/85 px-5 py-3.5 text-sm font-bold text-rose-100"
          >
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Create Room */}
          <form
            onSubmit={handleCreateRoom}
            className="space-y-4 rounded-[2rem] border-2 border-white/20 bg-slate-900/80 p-6 text-white shadow-xl backdrop-blur lg:col-span-7"
          >
            <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
              <PlusCircle className="h-5 w-5 text-amber-300" />
              <h2 className="font-heading text-xl font-black uppercase">
                {t('createRoomHeading')}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-extrabold tracking-wide text-blue-200 uppercase">
                  {t('levelLabel')}
                </span>
                <select
                  value={levelSlug}
                  onChange={(e) => {
                    setLevelSlug(e.target.value)
                    setSelectedExamId('')
                  }}
                  aria-label={t('levelSelectAria')}
                  className="rounded-xl border-2 border-white/15 bg-slate-950/80 px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-amber-300"
                >
                  {levelChoices.map((slug) => (
                    <option key={slug} value={slug}>
                      {levelLabel(slug)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-extrabold tracking-wide text-blue-200 uppercase">
                  {t('maxPlayersLabel')}
                </span>
                <select
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  aria-label={t('maxPlayersAria')}
                  className="rounded-xl border-2 border-white/15 bg-slate-950/80 px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-amber-300"
                >
                  <option value={2}>{t('playersOption', { count: 2 })}</option>
                  <option value={3}>{t('playersOption', { count: 3 })}</option>
                  <option value={4}>{t('playersOption', { count: 4 })}</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-extrabold tracking-wide text-blue-200 uppercase">
                {t('examSetLabel')}
              </span>
              <select
                value={effectiveExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                disabled={examsLoading}
                aria-label={t('examSelectAria')}
                className="rounded-xl border-2 border-white/15 bg-slate-950/80 px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-amber-300 disabled:opacity-60"
              >
                {filteredExams.length === 0 ? (
                  <option value="">
                    {examsLoading ? t('loadingExams') : t('noMatchingExamOption')}
                  </option>
                ) : (
                  filteredExams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.name} ({levelLabel(ex.levelSlug)})
                    </option>
                  ))
                )}
              </select>
            </label>
            {!examsLoading && filteredExams.length === 0 && (
              <div className="rounded-xl border border-amber-300/35 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-100">
                <p className="font-bold">
                  {t('noLevelExamNotice', { level: levelLabel(levelSlug) })}
                </p>
                {alternativeLevels.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-amber-200/90">{t('quickSwitch')}</span>
                    {alternativeLevels.map((slug) => (
                      <button
                        key={slug}
                        type="button"
                        onClick={() => {
                          setLevelSlug(slug)
                          setSelectedExamId('')
                        }}
                        className="cursor-pointer rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-black text-slate-950 uppercase hover:brightness-105"
                      >
                        {levelLabel(slug)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-extrabold tracking-wide text-blue-200 uppercase">
                {t('roomTitleLabel')}
              </span>
              <input
                type="text"
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                maxLength={100}
                placeholder={t('roomTitlePlaceholder')}
                className="rounded-xl border-2 border-white/15 bg-slate-950/80 px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-amber-300"
              />
            </label>

            <button
              type="submit"
              disabled={isCreating || (!authed ? false : !effectiveExamId)}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 px-6 py-3.5 text-sm font-black tracking-wide text-slate-950 uppercase shadow-lg transition-transform hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Swords className="h-4 w-4" />
              <span>
                {!authed
                  ? t('loginToCreate')
                  : isCreating
                    ? t('openingRoom')
                    : t('createRoomButton')}
              </span>
            </button>
          </form>

          {/* Join by Code */}
          <form
            onSubmit={handleJoinByCode}
            className="flex flex-col justify-between space-y-4 rounded-[2rem] border-2 border-white/20 bg-slate-900/80 p-6 text-white shadow-xl backdrop-blur lg:col-span-5"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
                <Users className="h-5 w-5 text-sky-300" />
                <h2 className="font-heading text-xl font-black uppercase">
                  {t('joinByCodeHeading')}
                </h2>
              </div>
              <p className="text-sm text-blue-100/80">{t('joinByCodeDesc')}</p>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                placeholder={t('joinCodePlaceholder')}
                aria-label={t('joinCodeAria')}
                className="w-full rounded-2xl border-2 border-white/20 bg-slate-950/90 px-4 py-3.5 text-center font-mono text-2xl font-black tracking-[0.35em] text-amber-300 uppercase outline-none focus:border-sky-400"
              />
            </div>

            <button
              type="submit"
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-sky-400 to-blue-600 px-6 py-3.5 text-sm font-black tracking-wide text-white uppercase shadow-lg transition-transform hover:brightness-105 active:scale-[0.99]"
            >
              <span>{t('joinNow')}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* History */}
        <section className="rounded-[2rem] border-2 border-white/20 bg-slate-900/80 p-6 text-white shadow-xl backdrop-blur">
          <div className="mb-4 flex items-center gap-2.5 border-b border-white/10 pb-3">
            <History className="h-5 w-5 text-emerald-300" />
            <h2 className="font-heading text-xl font-black uppercase">{t('historyHeading')}</h2>
          </div>

          {!authed ? (
            <p className="text-sm text-blue-200/80">{t('loginToViewHistory')}</p>
          ) : historyLoading ? (
            <p className="text-sm text-blue-200/80">{t('loadingHistory')}</p>
          ) : history.length === 0 ? (
            <p className="text-sm text-blue-200/80">{t('emptyHistory')}</p>
          ) : (
            <div className="space-y-2.5">
              {history.map((item) => (
                <Link
                  key={item.resultId}
                  href={`/challenges/result/${item.resultId}`}
                  className={cn(
                    'flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 transition-colors hover:border-amber-300/40 hover:bg-slate-900',
                  )}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-indigo-500/30 px-2 py-0.5 font-mono text-xs font-black text-indigo-200">
                        {item.code}
                      </span>
                      <span className="font-bold text-white">{item.title}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-blue-200/75">
                      {levelLabel(item.levelSlug)} ·{' '}
                      {t('playersCount', { count: item.playerCount })} ·{' '}
                      {new Date(item.playedAt).toLocaleString(locale === 'en' ? 'en-US' : 'vi-VN')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {item.myRank != null && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-black text-amber-200">
                        <Trophy className="h-3.5 w-3.5" />
                        {t('rankBadge', { rank: item.myRank })}
                      </span>
                    )}
                    <span className="rounded-xl bg-emerald-500/20 px-3 py-1 text-xs font-black text-emerald-200">
                      {t('scoreBadge', { score: item.myScore })}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
