'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'

import { SpeakingIntro } from './speaking-intro'
import { SpeakingMicCheck } from './speaking-mic-check'
import { SpeakingPreview } from './speaking-preview'
import { SpeakingResult } from './speaking-result'
import { SpeakingSubmitDialog } from './speaking-submit-dialog'
import { SpeakingWorkbench } from './speaking-workbench'

import { ROUTES } from '@/constants'
import { ApiError } from '@/lib/api-client'
import type { SpeakingAnswer, SpeakingTest } from '@/types/speaking'

interface SpeakingFlowProps {
  test: SpeakingTest
  backHref?: string
  onExit?: () => void
  onSubmitSpeaking?: (answers: Record<string, SpeakingAnswer>) => Promise<void>
}

type Phase = 'intro' | 'miccheck' | 'take' | 'result' | 'preview'

/**
 * Điều phối luồng bài thi Nói: hướng dẫn → kiểm tra mic → làm bài → kết quả.
 */
export function SpeakingFlow({
  test,
  backHref = ROUTES.SPEAKING,
  onExit,
  onSubmitSpeaking,
}: SpeakingFlowProps): React.ReactElement {
  const router = useRouter()
  const pathname = usePathname()
  const [phase, setPhase] = useState<Phase>('intro')
  const [answers, setAnswers] = useState<Record<string, SpeakingAnswer>>({})
  const [submitOpen, setSubmitOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [needsLogin, setNeedsLogin] = useState(false)

  const total = useMemo(
    () => test.attempt.parts.reduce((n, p) => n + p.questions.length, 0),
    [test],
  )
  const unanswered = total - Object.keys(answers).filter((id) => answers[id]?.answered).length

  const handleExit = () => {
    if (onExit) {
      onExit()
      return
    }
    router.push(backHref)
  }

  const handleAnswered = (id: string, partial: Omit<SpeakingAnswer, 'questionId'>) => {
    setAnswers((prev) => ({ ...prev, [id]: { questionId: id, ...partial } }))
  }

  const confirmSubmit = async () => {
    setSubmitting(true)
    setSubmitError(null)
    setNeedsLogin(false)
    if (onSubmitSpeaking) {
      try {
        await onSubmitSpeaking(answers)
      } catch (err) {
        const is401 = err instanceof ApiError && err.status === 401
        setNeedsLogin(is401)
        setSubmitError(
          is401
            ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để nộp bài Nói.'
            : err instanceof Error
              ? err.message
              : 'Không nộp được bài Nói. Vui lòng thử lại.',
        )
        setSubmitting(false)
      }
      return
    }
    setTimeout(() => {
      setSubmitting(false)
      setSubmitOpen(false)
      setPhase('result')
    }, 800)
  }

  if (phase === 'take') {
    const loginHref = needsLogin
      ? `/login?redirect=${encodeURIComponent(pathname || ROUTES.SPEAKING)}`
      : undefined
    return (
      <>
        <SpeakingWorkbench
          attempt={test.attempt}
          answers={answers}
          onAnswered={handleAnswered}
          onOpenSubmit={() => {
            setSubmitError(null)
            setNeedsLogin(false)
            setSubmitOpen(true)
          }}
          onPrevious={() => setPhase('intro')}
          onExit={handleExit}
        />
        <SpeakingSubmitDialog
          open={submitOpen}
          unanswered={unanswered}
          submitting={submitting}
          error={submitError}
          loginHref={loginHref}
          onCancel={() => {
            setSubmitError(null)
            setNeedsLogin(false)
            setSubmitOpen(false)
          }}
          onConfirm={() => void confirmSubmit()}
        />
      </>
    )
  }

  if (phase === 'result') {
    return (
      <SpeakingResult
        attempt={test.attempt}
        onBack={handleExit}
        onReview={() => setPhase('preview')}
      />
    )
  }

  if (phase === 'preview') {
    return (
      <SpeakingPreview attempt={test.attempt} answers={answers} onBack={() => setPhase('result')} />
    )
  }

  if (phase === 'miccheck') {
    return <SpeakingMicCheck onSkip={() => setPhase('take')} onDone={() => setPhase('take')} />
  }

  return (
    <SpeakingIntro
      name={test.name}
      timeLabel={test.attempt.time}
      diamond={test.attempt.diamond}
      onStart={() => setPhase('miccheck')}
      onBack={handleExit}
    />
  )
}
