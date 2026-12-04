import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { WritingFlow } from './writing-flow'
import { WritingIntro } from './writing-intro'
import { WritingFlowRoute } from './writing-result'
import { WritingResultOverview } from './writing-result-overview'
import { WritingStoryImage } from './writing-story-image'

import { ApiError } from '@/lib/api-client'
import { useAuthStore } from '@/store/auth-store'
import type { WritingAttempt, WritingTest } from '@/types/writing'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  examData: null as unknown,
  examLoading: false,
  examError: null as Error | null,
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
  usePathname: () => '/write/real-write-id',
  useSearchParams: () => new URLSearchParams(),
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
  useWritingSubmissionDetail: () => ({ data: undefined, isLoading: false, error: null }),
  useWritingHistory: () => ({ data: undefined, isLoading: false, error: null }),
}))

const sampleAttempt: WritingAttempt = {
  id: 'w-att-1',
  headerBadge: 'FLYERS',
  headerTitle: 'Flyers Writing 1',
  badge: 'Chờ chấm',
  maxScore: 5,
  score: 0,
  prompt: {
    title: 'Story Writing',
    instruction: 'Look at the pictures and write a story.',
    images: [],
    sampleAnswer: 'Sample text',
  },
  userAnswer: 'My story',
  feedback: {
    comment: 'Bài viết đã được gửi lên hệ thống.',
    errors: '—',
    tips: '—',
  },
  minutes: 15,
  submittedAt: '2026-11-30',
}

const sampleTest: WritingTest = {
  id: 'w-test-1',
  name: 'Flyers Writing 1',
  attempt: sampleAttempt,
}

describe('Writing flows integration & status clarity', () => {
  beforeEach(() => {
    mocks.push.mockReset()
    mocks.examData = null
    mocks.examLoading = false
    mocks.examError = null
  })

  afterEach(() => {
    cleanup()
    useAuthStore.setState({ accessToken: null, user: null, status: 'idle' })
  })

  it('WritingIntro wires top-left back button to onBack', () => {
    const onBack = vi.fn()
    render(<WritingIntro test={sampleTest} onStart={vi.fn()} onBack={onBack} />)
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('WritingFlow passes back navigation from intro and displays submit error alert when API rejects', async () => {
    const onSubmitAnswer = vi.fn().mockRejectedValue(new ApiError('Unauthorized', 401))
    render(
      <WritingFlow test={sampleTest} backHref="/write" onSubmitAnswer={onSubmitAnswer} />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Quay lại' }))
    expect(mocks.push).toHaveBeenCalledWith('/write')

    fireEvent.click(screen.getByRole('button', { name: 'Bước tiếp theo' }))

    // Verify help & expand toolbar controls on WritingWorkbench
    fireEvent.click(screen.getByRole('button', { name: 'Trợ giúp' }))
    expect(screen.getByText(/tối thiểu 20 từ/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }))
    fireEvent.click(screen.getByRole('button', { name: 'Phóng to' }))
    expect(screen.getByRole('button', { name: 'Phóng to' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: /Nộp bài/i }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Nộp bài' }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })
    expect(screen.getByRole('link', { name: /Đăng nhập/i })).toHaveAttribute(
      'href',
      expect.stringContaining('/login?redirect='),
    )
  })

  it('WritingResultOverview clearly distinguishes pending grading from graded teacher score', () => {
    const { rerender } = render(
      <WritingResultOverview
        attempt={sampleAttempt}
        gradingStatus="PENDING"
        onRetake={vi.fn()}
        onReview={vi.fn()}
        onNext={vi.fn()}
      />,
    )
    expect(screen.getByText(/Đang chờ giáo viên chấm điểm/i)).toBeInTheDocument()
    expect(screen.queryByText('Bạn vừa đạt số điểm')).toBeNull()

    rerender(
      <WritingResultOverview
        attempt={{
          ...sampleAttempt,
          badge: 'Đã chấm',
          score: 4,
          feedback: { comment: 'Rất tốt, câu chuyện mạch lạc.', errors: '', tips: '' },
        }}
        gradingStatus="GRADED"
        onRetake={vi.fn()}
        onReview={vi.fn()}
        onNext={vi.fn()}
      />,
    )
    expect(screen.getByText(/Giáo viên đã chấm điểm/i)).toBeInTheDocument()
    expect(screen.getByText(/Rất tốt, câu chuyện mạch lạc/i)).toBeInTheDocument()
  })

  it('WritingResultOverview hiển thị gợi ý sơ bộ AI khi bài đang chờ giáo viên duyệt', () => {
    render(
      <WritingResultOverview
        attempt={{
          ...sampleAttempt,
          aiScore: 4,
          aiFeedback: {
            comment: 'Câu chuyện bám sát tranh minh họa.',
            errors: 'Thiếu thì quá khứ ở câu 2.',
            tips: 'Thêm từ nối diễn đạt.',
          },
        }}
        gradingStatus="PENDING"
        onRetake={vi.fn()}
        onReview={vi.fn()}
        onNext={vi.fn()}
      />,
    )
    expect(screen.getByText(/Đang chờ giáo viên chấm điểm/i)).toBeInTheDocument()
    expect(screen.getByText(/Gợi ý sơ bộ từ/i)).toBeInTheDocument()
    expect(screen.getByText('4/5 điểm')).toBeInTheDocument()
    expect(screen.getByText(/Câu chuyện bám sát tranh minh họa/i)).toBeInTheDocument()
  })

  it('WritingStoryImage renders friendly placeholder text instead of TODO', () => {
    render(<WritingStoryImage image={{ slot: 'story-img-1', src: null, alt: 'Picture 1' }} />)
    expect(screen.queryByText(/TODO/i)).toBeNull()
    expect(screen.getByText(/Hình minh họa đang được cập nhật/i)).toBeInTheDocument()
  })

  it('WritingFlowRoute shows login prompt when unauthenticated on real exam slug', () => {
    useAuthStore.setState({ accessToken: null, user: null, status: 'unauthenticated' })
    render(<WritingFlowRoute slug="real-write-id" />)
    expect(screen.getByRole('link', { name: /Đăng nhập ngay/i })).toHaveAttribute(
      'href',
      '/login?redirect=%2Fwrite%2Freal-write-id',
    )
  })

  it('WritingResultOverview opens SupportInfoDialog when clicking Hỗ trợ trực tuyến and WritingIntro avoids misleading free/AI toggle copy', () => {
    render(
      <WritingResultOverview
        attempt={sampleAttempt}
        gradingStatus="PENDING"
        onRetake={vi.fn()}
        onReview={vi.fn()}
        onNext={vi.fn()}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Hỗ trợ trực tuyến/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    cleanup()
    render(<WritingIntro test={sampleTest} onStart={vi.fn()} onBack={vi.fn()} />)
    expect(screen.queryByText(/Miễn phí/i)).toBeNull()
    expect(screen.queryByText(/xin mã lớp học/i)).toBeNull()
  })
})
