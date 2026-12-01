import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SpeakingFlow } from './speaking-flow'
import { SpeakingIntro } from './speaking-intro'
import { SpeakingPreview } from './speaking-preview'
import { SpeakingResult } from './speaking-result'
import { SpeakingFlowRoute } from './speaking-result-route'

import { ApiError } from '@/lib/api-client'
import { useAuthStore } from '@/store/auth-store'
import type { SpeakingTest } from '@/types/speaking'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  print: vi.fn(),
  examData: null as unknown,
  examLoading: false,
  examError: null as Error | null,
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
  usePathname: () => '/speaking/real-exam-id',
}))

vi.mock('@/providers/site-config-provider', async () => {
  const { mergeSiteConfig, resolveMapText, resolveSiteAsset } = await import('@/lib/site-config')
  const cfg = mergeSiteConfig({})
  return {
    useSiteConfig: () => ({
      config: cfg,
      language: 'vi' as const,
      setLanguage: vi.fn(),
      resolveAsset: resolveSiteAsset,
      mapText: (k: string, vars?: Record<string, string | number>) =>
        resolveMapText(cfg, k, 'vi', vars),
    }),
  }
})

vi.mock('@/hooks/use-student-exams', () => ({
  useStudentExam: () => ({
    data: mocks.examData,
    isLoading: mocks.examLoading,
    error: mocks.examError,
  }),
  useSubmitExamAttempt: () => ({ mutateAsync: vi.fn() }),
  useSpeakingSubmissionDetail: () => ({ data: undefined, isLoading: false, error: null }),
  useSpeakingHistory: () => ({ data: undefined, isLoading: false, error: null }),
}))

const sampleTest: SpeakingTest = {
  id: 'sp-test-1',
  name: 'Flyers Speaking 1',
  attempt: {
    id: 'sp-att-1',
    userName: 'MINH AN',
    flyerId: '101',
    testTitle: 'Flyers Speaking 1',
    testName: 'Flyers Speaking 1',
    diamond: 1,
    time: '10 phút',
    submittedAt: '2026-11-30',
    parts: [
      {
        id: 'p-1',
        indexLabel: 'Part 1',
        title: 'Warm up',
        instruction: 'Answer briefly.',
        questions: [
          {
            id: 'q-1',
            kind: 'mic-plain',
            text: 'What is your name?',
          },
        ],
      },
    ],
  },
}

describe('Speaking flows integration & controls', () => {
  beforeEach(() => {
    mocks.push.mockReset()
    mocks.print.mockReset()
    mocks.examData = null
    mocks.examLoading = false
    mocks.examError = null
    vi.stubGlobal('print', mocks.print)
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    useAuthStore.setState({ accessToken: null, user: null, status: 'idle' })
  })

  it('SpeakingIntro triggers onBack when clicking exit button', () => {
    const onBack = vi.fn()
    render(<SpeakingIntro name="Flyers Speaking 1" onStart={vi.fn()} onBack={onBack} />)
    fireEvent.click(screen.getByRole('button', { name: 'Thoát' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('SpeakingFlow navigates backHref from intro and shows submit error dialog on failure', async () => {
    const onSubmitSpeaking = vi.fn().mockRejectedValue(new ApiError('Unauthorized', 401))

    render(
      <SpeakingFlow
        test={sampleTest}
        backHref="/testlevels/flyers"
        onSubmitSpeaking={onSubmitSpeaking}
      />,
    )

    // Exit from intro goes to backHref
    fireEvent.click(screen.getByRole('button', { name: 'Thoát' }))
    expect(mocks.push).toHaveBeenCalledWith('/testlevels/flyers')

    // Start -> Mic check -> Skip -> Workbench
    fireEvent.click(screen.getByRole('button', { name: 'Bước tiếp theo' }))
    fireEvent.click(screen.getByRole('button', { name: /Bỏ qua/i }))

    // Open submit modal -> Confirm submit -> Expect inline alert + login CTA
    const [submitTrigger] = screen.getAllByRole('button', { name: /Nộp bài/i })
    expect(submitTrigger).toBeDefined()
    fireEvent.click(submitTrigger!)
    fireEvent.click(screen.getByRole('button', { name: /Có, nộp bài/i }))

    await waitFor(() => {
      const alert = screen.getByRole('alert')
      expect(alert).toBeInTheDocument()
    })
    expect(screen.getByRole('link', { name: /Đăng nhập/i })).toHaveAttribute(
      'href',
      expect.stringContaining('/login?redirect='),
    )
  })

  it('SpeakingPreview triggers window.print on Report, adapts non-Starters level badge, and handles empty replay', () => {
    render(<SpeakingPreview attempt={sampleTest.attempt} answers={{}} onBack={vi.fn()} />)

    expect(screen.queryByAltText('STARTERS logo')).toBeNull()
    expect(screen.getByText('FLYERS')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Report/i }))
    expect(mocks.print).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: /Nghe lại bài nói/i }))
    expect(screen.getByText(/chưa có bản thu âm/i)).toBeInTheDocument()
  })

  it('SpeakingResult uses complete copy without unfinished trailing ellipsis', () => {
    render(<SpeakingResult attempt={sampleTest.attempt} onReview={vi.fn()} onBack={vi.fn()} />)
    expect(screen.queryByText(/chấm điểm hoặc\.\.\./)).toBeNull()
  })

  it('SpeakingFlowRoute shows login prompt when unauthenticated on real exam slug', () => {
    useAuthStore.setState({ accessToken: null, user: null, status: 'unauthenticated' })
    render(<SpeakingFlowRoute slug="real-exam-id" />)
    expect(screen.getByRole('link', { name: /Đăng nhập ngay/i })).toHaveAttribute(
      'href',
      '/login?redirect=%2Fspeaking%2Freal-exam-id',
    )
  })
})
