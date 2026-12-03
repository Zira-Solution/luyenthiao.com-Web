'use client'

import {
  ChevronLeft,
  Clock,
  CheckCircle,
  XCircle,
  ArrowRight,
  Star,
  HelpCircle,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useCallback, useState, useEffect, useRef } from 'react'

import { LEVEL_TESTS, MOCK_QUESTIONS } from './placement-test-data'
import { playBeep } from './placement-test-sound'

import { useDemoExam, usePublicExams } from '@/hooks/use-student-exams'
import {
  checkPlacementAnswer,
  fetchPlacementQuestions,
  submitExamAttempt,
} from '@/lib/api/student-exams'
import { cn } from '@/lib/utils'
import type { PlacementCheckResult } from '@/schemas/student-exam'
import { useAuthStore } from '@/store/auth-store'

interface QuizQuestionItem {
  id: string
  text: string
  options: string[]
  source: 'api' | 'mock'
  mockCorrect?: number
  mockExplanation?: string
}

function generatePlacementAttemptId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `placement_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

const LEVEL_DESC_KEYS = {
  starters: 'levelDesc_starters',
  movers: 'levelDesc_movers',
  flyers: 'levelDesc_flyers',
  toefl_primary: 'levelDesc_toefl_primary',
} as const

export function PlacementTestView(): React.ReactElement {
  const t = useTranslations('Placement')
  const router = useRouter()
  const authStatus = useAuthStore((s) => s.status)
  const user = useAuthStore((s) => s.user)
  const { data: demoExam } = useDemoExam(true)
  const { data: publicExams = [] } = usePublicExams()

  const [gameState, setGameState] = useState<'lobby' | 'quiz' | 'result'>('lobby')
  const [selectedLevel, setSelectedLevel] = useState<(typeof LEVEL_TESTS)[0] | null>(null)
  const [loadingLevelId, setLoadingLevelId] = useState<string | null>(null)

  // Quiz states
  const [questions, setQuestions] = useState<QuizQuestionItem[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [checkedResult, setCheckedResult] = useState<PlacementCheckResult | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [checkError, setCheckError] = useState<string | null>(null)
  const [score, setScore] = useState(0)

  // Timer & idempotency states
  const [timeLeft, setTimeLeft] = useState(0)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const attemptClientIdRef = useRef<string>(generatePlacementAttemptId())
  const hasSavedAttemptRef = useRef(false)

  const currentQuestion: QuizQuestionItem = questions[currentIndex] || {
    id: '0',
    text: '',
    options: [],
    source: 'mock',
    mockCorrect: 0,
    mockExplanation: '',
  }
  const isAnswerSubmitted = checkedResult !== null

  // Handle level select: load from DB first, fallback to MOCK_QUESTIONS when empty/offline
  const startTest = async (level: (typeof LEVEL_TESTS)[0]) => {
    if (loadingLevelId) return
    playBeep('click')
    setLoadingLevelId(level.id)

    let nextQuestions: QuizQuestionItem[] = []
    try {
      const apiQuestions = await fetchPlacementQuestions(level.id)
      if (apiQuestions.length > 0) {
        nextQuestions = apiQuestions.map((q) => ({
          id: q.id,
          text: q.text,
          options: q.options,
          source: 'api',
        }))
      }
    } catch {
      // Fall back to curated local questions if placement API is unavailable
    } finally {
      setLoadingLevelId(null)
    }

    if (nextQuestions.length === 0) {
      nextQuestions = (MOCK_QUESTIONS[level.id] || []).map((q) => ({
        id: String(q.id),
        text: q.text,
        options: q.options,
        source: 'mock',
        mockCorrect: q.correct,
        mockExplanation: q.explanation,
      }))
    }

    attemptClientIdRef.current = generatePlacementAttemptId()
    hasSavedAttemptRef.current = false
    setSelectedLevel(level)
    setQuestions(nextQuestions)
    setCurrentIndex(0)
    setSelectedAnswer(null)
    setCheckedResult(null)
    setCheckError(null)
    setScore(0)
    setTimeLeft(level.timeLimit)
    setGameState('quiz')
  }

  const submitTest = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    playBeep('victory')
    setGameState('result')

    if (
      authStatus === 'authenticated' &&
      selectedLevel &&
      questions.length > 0 &&
      !hasSavedAttemptRef.current
    ) {
      hasSavedAttemptRef.current = true
      const totalQuestions = questions.length
      const pctScore = Math.round((score / totalQuestions) * 100)
      const timeSpentSec = Math.max(1, selectedLevel.timeLimit - timeLeft)
      const source = questions[0]?.source ?? 'mock'
      void submitExamAttempt({
        levelSlug: selectedLevel.id,
        examTitle: t('attemptTitle', { name: selectedLevel.name }),
        clientAttemptId: attemptClientIdRef.current,
        score: pctScore,
        total: 100,
        correctCount: score,
        totalQuestions,
        timeSpentSec,
        data: { kind: 'placement', source, levelSlug: selectedLevel.id },
      }).catch(() => {
        /* ignore history sync failures so the student can still view results */
      })
    }
  }, [authStatus, selectedLevel, questions, score, timeLeft, t])

  // Timer Effect
  useEffect(() => {
    if (gameState === 'quiz' && timeLeft > 0) {
      timerRef.current = setTimeout(() => {
        setTimeLeft((prev) => prev - 1)
      }, 1000)
    } else if (timeLeft === 0 && gameState === 'quiz') {
      const id = setTimeout(() => submitTest(), 0)
      return () => clearTimeout(id)
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [timeLeft, gameState, submitTest])

  // Answer Select
  const handleSelectAnswer = (idx: number) => {
    if (isAnswerSubmitted || isChecking) return
    playBeep('click')
    setCheckError(null)
    setSelectedAnswer(idx)
  }

  // Submit current answer
  const handleSubmitAnswer = async () => {
    if (selectedAnswer === null || isAnswerSubmitted || isChecking) return
    setCheckError(null)

    let result: PlacementCheckResult
    if (currentQuestion.source === 'api') {
      setIsChecking(true)
      try {
        result = await checkPlacementAnswer(currentQuestion.id, selectedAnswer)
      } catch (err) {
        setCheckError(
          err instanceof Error ? err.message : t('checkErrorFallback'),
        )
        return
      } finally {
        setIsChecking(false)
      }
    } else {
      result = {
        correct: selectedAnswer === currentQuestion.mockCorrect,
        correctIndex: currentQuestion.mockCorrect ?? -1,
        explanation: currentQuestion.mockExplanation ?? '',
      }
    }

    if (result.correct) {
      playBeep('correct')
      setScore((prev) => prev + 1)
    } else {
      playBeep('incorrect')
    }

    setCheckedResult(result)
  }

  // Next question or view result
  const handleNext = () => {
    playBeep('click')
    setCheckError(null)
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1)
      setSelectedAnswer(null)
      setCheckedResult(null)
    } else {
      submitTest()
    }
  }

  return (
    <div className="animate-in fade-in text-shadow-game-title z-10 mx-auto flex w-full max-w-7xl flex-col items-center px-4 py-4 pb-[120px] duration-500 md:px-8 md:py-6">
      {/* Header section */}
      <div className="text-shadow-game-title mb-5 flex w-full items-center justify-between">
        <button
          onClick={() => {
            playBeep('click')
            if (gameState !== 'lobby') {
              if (confirm(t('cancelConfirm'))) {
                setGameState('lobby')
              }
            } else {
              router.push('/')
            }
          }}
          className="bg-topbar-blue-bg/80 hover:bg-topbar-blue-hover text-shadow-game-title flex cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-blue-500/30 px-4 py-2 text-xs font-black tracking-wider text-white uppercase transition-all active:translate-y-[2px] md:gap-2 md:text-sm"
        >
          <ChevronLeft className="text-yellow-450 text-shadow-game-title h-4 w-4 md:h-5 md:w-5" />
          <span>{t('back')}</span>
        </button>

        <h1 className="font-heading text-shadow-game-title hidden text-3xl font-black tracking-wider text-white uppercase drop-shadow-lg sm:block md:text-5xl">
          {gameState === 'quiz'
            ? t('headingQuiz')
            : gameState === 'result'
              ? t('headingResult')
              : t('headingLobby')}
        </h1>

        <div className="bg-topbar-blue-bg/80 text-shadow-game-title flex items-center gap-2 rounded-2xl border-2 border-blue-500/30 px-4 py-1.5">
          <Star className="text-yellow-450 fill-yellow-450 text-shadow-game-title h-5 w-5 animate-pulse" />
          <span className="text-shadow-game-title text-xs font-black text-white md:text-sm">
            {authStatus === 'authenticated' && user
              ? user.fullName || user.username || t('defaultStudent')
              : t('trialGuest')}
          </span>
        </div>
      </div>

      {gameState === 'lobby' && (
        /* LOBBY VIEW - Test Selection */
        <div className="text-shadow-game-title flex w-full flex-col items-center">
          <div className="text-shadow-game-title mb-6 max-w-2xl text-center">
            <h2 className="font-heading text-shadow-game-title mb-3 text-xl font-black tracking-wider text-white uppercase md:text-3xl">
              {t('chooseLevel')}
            </h2>
            <p className="text-shadow-game-title text-xs leading-relaxed font-bold text-blue-200 md:text-sm">
              {t('intro')}
            </p>
            {demoExam && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-amber-300/40 bg-amber-400/15 px-4 py-3 text-xs font-bold text-amber-100">
                <span>{t('demoBanner', { name: demoExam.name })}</span>
                <button
                  type="button"
                  onClick={() => {
                    playBeep('click')
                    router.push('/check-point/demo')
                  }}
                  className="cursor-pointer rounded-xl bg-amber-400 px-3.5 py-1.5 font-black text-slate-950 shadow transition hover:bg-amber-300"
                >
                  {t('takeDemoButton')}
                </button>
              </div>
            )}
          </div>

          <div className="text-shadow-game-title grid w-full max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
            {LEVEL_TESTS.map((test) => {
              const officialCount = publicExams.filter((e) => e.levelSlug === test.id).length
              const descKey = LEVEL_DESC_KEYS[test.id as keyof typeof LEVEL_DESC_KEYS]
              const levelDesc = descKey ? t(descKey) : test.desc
              return (
                <div
                  key={test.id}
                  onClick={() => void startTest(test)}
                  className="bg-ranking-table-bg hover:bg-placement-hover-bg border-ranking-table-border group text-shadow-game-title flex transform cursor-pointer gap-4 rounded-3xl border-3 p-6 shadow-[0_8px_16px_rgba(0,0,0,0.4)] transition-all duration-300 hover:-translate-y-1 hover:border-yellow-400 hover:shadow-[0_12px_24px_rgba(234,179,8,0.2)]"
                >
                  <div className="text-shadow-game-title flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-blue-500/20 bg-gradient-to-b from-slate-800 to-slate-900 text-3xl transition-transform group-hover:scale-110">
                    {test.icon}
                  </div>
                  <div className="text-shadow-game-title flex flex-col justify-between">
                    <div>
                      <h3 className="group-hover:text-yellow-350 text-shadow-game-title text-base font-black tracking-wide text-white uppercase transition-colors md:text-lg">
                        {test.name}
                      </h3>
                      <p className="text-shadow-game-title mt-1 text-xs leading-relaxed font-semibold text-blue-300">
                        {loadingLevelId === test.id ? t('loadingQuestions') : levelDesc}
                      </p>
                    </div>
                    <div className="text-shadow-game-title mt-3 flex flex-wrap items-center gap-4 text-[10px] font-black tracking-widest text-white/50 uppercase transition-colors group-hover:text-white/80">
                      <span className="text-shadow-game-title flex items-center gap-1">
                        <Clock className="text-shadow-game-title h-3.5 w-3.5 text-blue-400" />{' '}
                        {test.timeLimit}s
                      </span>
                      <span className="text-shadow-game-title flex items-center gap-1">
                        <HelpCircle className="text-shadow-game-title h-3.5 w-3.5 text-orange-400" />{' '}
                        {t('questionsCount', { count: test.questionsCount })}
                      </span>
                      {officialCount > 0 && (
                        <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-emerald-300">
                          {t('officialExamsCount', { count: officialCount })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {gameState === 'quiz' && selectedLevel && questions.length > 0 && (
        /* QUIZ VIEW - Active quiz playing */
        <div className="text-shadow-game-title flex w-full max-w-3xl flex-col items-center">
          {/* Progress bar and countdown timer */}
          <div className="bg-ranking-table-bg/90 border-ranking-table-border text-shadow-game-title mb-6 flex w-full items-center justify-between gap-6 rounded-[2rem] border-3 p-4">
            <div className="text-shadow-game-title flex-1">
              <div className="text-shadow-game-title mb-1.5 flex justify-between text-[10px] font-black tracking-wider text-white uppercase md:text-xs">
                <span>
                  {t('progressLabel', { current: currentIndex + 1, total: questions.length })}
                </span>
                <span>{Math.round(((currentIndex + 1) / questions.length) * 100)}%</span>
              </div>
              <div className="text-shadow-game-title h-3 w-full overflow-hidden rounded-full border border-blue-500/20 bg-blue-950">
                <div
                  className="text-shadow-game-title h-full bg-gradient-to-r from-green-400 to-emerald-500 transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }} // clone-gate-ignore
                />
              </div>
            </div>

            <div className="bg-topbar-orange-bg border-topbar-orange-border text-shadow-game-title flex shrink-0 items-center gap-2 rounded-2xl border-2 px-4 py-2 text-sm font-black text-white shadow-md">
              <Clock className="text-shadow-game-title h-4 w-4 animate-spin" />
              <span>{timeLeft}s</span>
            </div>
          </div>

          {/* Question Card */}
          <div className="bg-ranking-table-bg border-ranking-table-border text-shadow-game-title w-full rounded-[2.2rem] border-3 p-6 shadow-[0_15px_30px_rgba(0,0,0,0.5)] backdrop-blur-sm md:p-8">
            <span className="bg-yellow-450/15 text-shadow-game-title rounded-lg border border-yellow-400/30 px-3 py-1 text-[10px] font-black tracking-widest text-yellow-400 uppercase">
              {t('levelTestSuffix', { name: selectedLevel.name })}
            </span>
            <h2 className="font-heading text-shadow-game-title mt-4 mb-6 text-lg leading-relaxed font-black text-white md:text-2xl">
              {currentQuestion.text}
            </h2>

            {/* Answer Options Grid */}
            <div className="text-shadow-game-title flex flex-col gap-4">
              {currentQuestion.options.map((opt, idx) => {
                const isSelected = selectedAnswer === idx
                const isCorrectAns = checkedResult?.correctIndex === idx

                let btnStyles =
                  'bg-game-input-focus-shadow hover:bg-game-input-hover-bg border-ranking-table-border text-white'
                let statusIcon = null

                if (isAnswerSubmitted) {
                  if (isCorrectAns) {
                    btnStyles = 'bg-green-500/20 border-green-500 text-green-400'
                    statusIcon = (
                      <CheckCircle className="text-shadow-game-title h-5 w-5 shrink-0 text-green-400" />
                    )
                  } else if (isSelected) {
                    btnStyles = 'bg-red-500/20 border-red-500 text-red-400'
                    statusIcon = (
                      <XCircle className="text-shadow-game-title h-5 w-5 shrink-0 text-red-400" />
                    )
                  } else {
                    btnStyles = 'bg-blue-950/20 border-blue-950/40 text-white/30'
                  }
                } else if (isSelected) {
                  btnStyles = 'bg-blue-600/35 border-blue-400 text-yellow-350 shadow-inner'
                }

                return (
                  <button
                    key={idx}
                    disabled={isAnswerSubmitted}
                    onClick={() => handleSelectAnswer(idx)}
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between rounded-2xl border-2 px-5 py-4 text-left text-sm font-bold transition-all md:text-base',
                      btnStyles,
                    )}
                  >
                    <div className="text-shadow-game-title flex items-center gap-3">
                      <span
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border text-xs font-black',
                          isSelected
                            ? 'border-blue-300 bg-blue-500 text-white'
                            : 'border-blue-500/20 bg-blue-950/40 text-blue-300',
                        )}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </div>
                    {statusIcon}
                  </button>
                )
              })}
            </div>

            {/* Answer Explanation (Appears after submission) */}
            {isAnswerSubmitted && checkedResult?.explanation && (
              <div className="animate-in fade-in slide-in-from-top-2 text-shadow-game-title mt-6 rounded-2xl border border-blue-400/20 bg-blue-500/10 p-4 text-xs leading-relaxed text-blue-200 md:text-sm">
                <span className="text-yellow-450 text-shadow-game-title mb-1 block font-black uppercase">
                  {t('explanationHeading')}
                </span>
                {checkedResult.explanation}
              </div>
            )}

            {checkError && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200"
              >
                {checkError}
              </p>
            )}

            {/* Submit / Next Button */}
            <div className="text-shadow-game-title mt-8 flex justify-end">
              {!isAnswerSubmitted ? (
                <button
                  onClick={() => void handleSubmitAnswer()}
                  disabled={selectedAnswer === null || isChecking}
                  className="text-shadow-game-title flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-green-800 bg-gradient-to-b from-green-400 to-green-600 px-6 py-3 text-xs font-black tracking-widest text-white uppercase shadow-md transition-all hover:scale-105 active:scale-95 disabled:opacity-50 md:text-sm"
                >
                  <span>{isChecking ? t('checking') : t('checkAnswer')}</span>
                  <CheckCircle className="text-shadow-game-title h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  className="text-shadow-game-title flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-blue-800 bg-gradient-to-b from-blue-400 to-blue-600 px-6 py-3 text-xs font-black tracking-widest text-white uppercase shadow-md transition-all hover:scale-105 active:scale-95 md:text-sm"
                >
                  <span>
                    {currentIndex === questions.length - 1 ? t('viewResult') : t('nextQuestion')}
                  </span>
                  <ArrowRight className="text-shadow-game-title h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {gameState === 'result' && selectedLevel && (
        /* RESULT VIEW - Test finished details */
        <div className="text-shadow-game-title flex w-full max-w-md flex-col items-center">
          <div className="bg-ranking-table-bg border-ranking-table-border text-shadow-game-title flex w-full flex-col items-center rounded-[2.2rem] border-3 p-8 text-center shadow-[0_15px_30px_rgba(0,0,0,0.5)] backdrop-blur-sm">
            {/* Trophy Icon */}
            <div className="text-shadow-game-title mb-6 flex h-24 w-24 animate-bounce items-center justify-center rounded-3xl border-3 border-white bg-gradient-to-b from-yellow-400 to-amber-500 text-5xl shadow-lg">
              🏆
            </div>

            <span className="text-yellow-450 text-shadow-game-title text-[10px] font-black tracking-widest uppercase">
              {t('completedBadge')}
            </span>
            <h2 className="font-heading text-shadow-game-title mt-1 mb-4 text-2xl font-black tracking-wide text-white uppercase md:text-3xl">
              {selectedLevel.name}
            </h2>

            {/* Score circle */}
            <div className="text-shadow-game-title relative mb-6 flex h-36 w-36 flex-col items-center justify-center rounded-full border-4 border-blue-500/30 bg-blue-950/40">
              <span className="text-shadow-game-title text-xs font-black tracking-wider text-white/60 uppercase">
                {t('correctLabel')}
              </span>
              <span className="text-yellow-350 text-shadow-game-title my-0.5 text-5xl font-black drop-shadow-md">
                {score}/{questions.length}
              </span>
              <span className="text-shadow-game-title text-xs font-extrabold text-emerald-400 uppercase">
                {t('accuracy', {
                  pct: questions.length > 0 ? Math.round((score / questions.length) * 100) : 0,
                })}
              </span>
            </div>

            {/* Assessment feedback */}
            <div className="text-shadow-game-title mb-6 w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed font-semibold text-blue-200 md:text-sm">
              {score === questions.length ? (
                <span>{t('feedbackPerfect')}</span>
              ) : score >= 1 ? (
                <span>{t('feedbackGood')}</span>
              ) : (
                <span>{t('feedbackPractice')}</span>
              )}
            </div>

            {/* Action buttons */}
            <div className="text-shadow-game-title flex w-full flex-col gap-3">
              {(() => {
                const firstExam = publicExams.find((e) => e.levelSlug === selectedLevel.id)
                if (!firstExam) return null
                return (
                  <button
                    type="button"
                    onClick={() => {
                      playBeep('click')
                      router.push(`/check-point/${firstExam.id}`)
                    }}
                    className="w-full cursor-pointer rounded-2xl border-2 border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 py-3 text-xs font-black tracking-widest text-white uppercase shadow-md transition-all hover:scale-105 active:scale-95 md:text-sm"
                  >
                    {t('takeOfficialExam', { name: firstExam.name })}
                  </button>
                )
              })()}

              <button
                type="button"
                onClick={() => {
                  playBeep('click')
                  router.push(`/testlevels/${selectedLevel.id}`)
                }}
                className="from-topbar-orange-bg to-placement-btn-to border-topbar-orange-hover text-shadow-game-title w-full cursor-pointer rounded-2xl border-2 bg-gradient-to-b py-3 text-xs font-black tracking-widest text-white uppercase shadow-md transition-all hover:scale-105 active:scale-95 md:text-sm"
              >
                {t('enterLevelMap', { name: selectedLevel.name })}
              </button>

              {demoExam && (
                <button
                  type="button"
                  onClick={() => {
                    playBeep('click')
                    router.push('/check-point/demo')
                  }}
                  className="w-full cursor-pointer rounded-2xl border-2 border-amber-500/60 bg-amber-400/20 py-2.5 text-xs font-black tracking-widest text-amber-200 uppercase transition-all hover:bg-amber-400/30 md:text-sm"
                >
                  {t('tryDemoExam', { name: demoExam.name })}
                </button>
              )}

              <button
                type="button"
                onClick={() => void startTest(selectedLevel)}
                className="text-shadow-game-title w-full cursor-pointer rounded-2xl border-2 border-blue-800 bg-gradient-to-b from-blue-400 to-blue-600 py-3 text-xs font-black tracking-widest text-white uppercase shadow-md transition-all hover:scale-105 active:scale-95 md:text-sm"
              >
                {t('retakeTest')}
              </button>

              <button
                onClick={() => {
                  playBeep('click')
                  setGameState('lobby')
                }}
                className="text-shadow-game-title w-full cursor-pointer rounded-2xl border-2 border-blue-800 bg-gradient-to-b from-blue-400 to-blue-600 py-3 text-xs font-black tracking-widest text-white uppercase shadow-md transition-all hover:scale-105 active:scale-95 md:text-sm"
              >
                {t('chooseAnotherLevel')}
              </button>

              <button
                onClick={() => {
                  playBeep('click')
                  router.push('/')
                }}
                className="bg-topbar-blue-bg/80 hover:bg-topbar-blue-hover text-shadow-game-title w-full cursor-pointer rounded-2xl border-2 border-blue-500/30 py-3 text-xs font-black tracking-widest text-white uppercase transition-all active:scale-95 md:text-sm"
              >
                {t('backHome')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
