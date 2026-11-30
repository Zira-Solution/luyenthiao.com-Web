'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'

import { WritingIntro } from './writing-intro'
import { WritingSubmitDialog } from './writing-submit-dialog'
import { WritingWorkbench } from './writing-workbench'

import { ROUTES } from '@/constants'
import { ApiError } from '@/lib/api-client'
import type { WritingTest } from '@/types/writing'

interface WritingFlowProps {
  test: WritingTest
  backHref?: string
  onSubmitAnswer?: (answer: string) => Promise<void>
}

type Phase = 'intro' | 'working'

/**
 * Điều phối luồng bài thi Viết: giới thiệu → làm bài → xác nhận nộp bài → kết quả.
 */
export function WritingFlow({
  test,
  backHref = ROUTES.WRITE,
  onSubmitAnswer,
}: WritingFlowProps): React.ReactElement {
  const router = useRouter()
  const pathname = usePathname()
  const [phase, setPhase] = useState<Phase>('intro')
  const [submitOpen, setSubmitOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [needsLogin, setNeedsLogin] = useState(false)
  const [draft, setDraft] = useState('')

  const attemptId = test.attempt.id

  const startExam = () => {
    setPhase('working')
  }

  const requestSubmit = (answer: string) => {
    setDraft(answer)
    setSubmitError(null)
    setNeedsLogin(false)
    setSubmitOpen(true)
  }

  const confirmSubmit = async () => {
    setSubmitting(true)
    setSubmitError(null)
    setNeedsLogin(false)
    if (onSubmitAnswer) {
      try {
        await onSubmitAnswer(draft)
      } catch (err) {
        const is401 = err instanceof ApiError && err.status === 401
        setNeedsLogin(is401)
        setSubmitError(
          is401
            ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để nộp bài Viết.'
            : err instanceof Error
              ? err.message
              : 'Không nộp được bài Viết. Vui lòng thử lại.',
        )
        setSubmitting(false)
      }
      return
    }
    setTimeout(() => {
      const q = new URLSearchParams({ answer: draft }).toString()
      router.push(`/write/result/${attemptId}?${q}`)
    }, 900)
  }

  const exitToExamList = () => {
    router.push(backHref)
  }

  if (phase === 'working') {
    const loginHref = needsLogin
      ? `/login?redirect=${encodeURIComponent(pathname || ROUTES.WRITE)}`
      : undefined
    return (
      <>
        <WritingWorkbench attempt={test.attempt} onSubmit={requestSubmit} onExit={exitToExamList} />
        <WritingSubmitDialog
          open={submitOpen}
          onCancel={() => {
            setSubmitError(null)
            setNeedsLogin(false)
            setSubmitOpen(false)
          }}
          onConfirm={() => void confirmSubmit()}
          submitting={submitting}
          error={submitError}
          loginHref={loginHref}
        />
      </>
    )
  }

  return <WritingIntro test={test} onStart={startExam} onBack={exitToExamList} />
}
