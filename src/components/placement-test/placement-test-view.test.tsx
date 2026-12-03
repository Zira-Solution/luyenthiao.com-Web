import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { PlacementTestView } from '@/components/placement-test/placement-test-view'
import { SiteConfigProvider } from '@/providers/site-config-provider'
import { useAuthStore } from '@/store/auth-store'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  fetchPlacementQuestions: vi.fn(),
  checkPlacementAnswer: vi.fn(),
  submitExamAttempt: vi.fn(),
  demoExam: {
    id: 'demo-1',
    name: 'Đề Demo Cambridge',
    levelSlug: 'movers',
    levelName: 'MOVERS',
    skills: ['listening', 'reading'],
  },
  publicExams: [
    {
      id: 'exam-m-1',
      name: 'Movers Test 1',
      levelSlug: 'movers',
      levelName: 'MOVERS',
      order: 1,
      skills: ['reading'],
    },
    {
      id: 'exam-tp-1',
      name: 'TOEFL Step 1',
      levelSlug: 'toefl_primary',
      levelName: 'TOEFL Primary',
      order: 1,
      skills: ['listening'],
    },
  ],
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
}))

vi.mock('@/hooks/use-student-exams', () => ({
  useDemoExam: () => ({ data: mocks.demoExam }),
  usePublicExams: () => ({ data: mocks.publicExams }),
}))

vi.mock('@/lib/api/student-exams', () => ({
  fetchPlacementQuestions: (...args: unknown[]) => mocks.fetchPlacementQuestions(...args),
  checkPlacementAnswer: (...args: unknown[]) => mocks.checkPlacementAnswer(...args),
  submitExamAttempt: (...args: unknown[]) => mocks.submitExamAttempt(...args),
}))

vi.mock('@/components/placement-test/placement-test-sound', () => ({
  playBeep: vi.fn(),
}))

describe('PlacementTestView BE integration', () => {
  beforeEach(() => {
    mocks.push.mockReset()
    mocks.fetchPlacementQuestions.mockReset().mockResolvedValue([])
    mocks.checkPlacementAnswer.mockReset()
    mocks.submitExamAttempt.mockReset().mockResolvedValue({ id: 'saved-att-1' })
  })

  afterEach(() => {
    cleanup()
    useAuthStore.setState({ accessToken: null, user: null, status: 'idle' })
  })

  it('displays guest fallback and official exam counts per BE level slug', () => {
    render(<PlacementTestView />)

    expect(screen.getByText('Khách trải nghiệm')).toBeInTheDocument()
    expect(screen.queryByText('Trial Account')).toBeNull()
    expect(screen.getByText('TOEFL Primary')).toBeInTheDocument()
    expect(screen.getAllByText('1 đề chính thức')).toHaveLength(2)
  })

  it('shows authenticated user name and routes from result screen to official exam, map, and demo', async () => {
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 'tok',
      user: {
        id: 7,
        role: 'USER',
        username: 'baoan',
        fullName: 'Nguyễn Bảo An',
      } as never,
    })

    render(<PlacementTestView />)
    expect(screen.getByText('Nguyễn Bảo An')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Movers (A1)'))

    const moversAnswers = ['Light', 'goes', 'They are playing soccer.']
    for (let idx = 0; idx < moversAnswers.length; idx += 1) {
      const answerText = moversAnswers[idx]
      if (!answerText) throw new Error('missing answer')
      fireEvent.click(await screen.findByRole('button', { name: new RegExp(answerText) }))
      fireEvent.click(screen.getByRole('button', { name: /Kiểm tra/ }))
      const nextBtn =
        idx === moversAnswers.length - 1
          ? await screen.findByRole('button', { name: /Xem kết quả/ })
          : await screen.findByRole('button', { name: /Câu tiếp theo/ })
      fireEvent.click(nextBtn)
    }

    expect(screen.getByText('3/3')).toBeInTheDocument()
    expect(screen.getByText('100% chính xác')).toBeInTheDocument()
    expect(screen.queryByText(/Coins/i)).toBeNull()
    expect(mocks.submitExamAttempt).toHaveBeenCalledTimes(1)
    expect(mocks.submitExamAttempt).toHaveBeenCalledWith(
      expect.objectContaining({
        levelSlug: 'movers',
        score: 100,
        total: 100,
        correctCount: 3,
        totalQuestions: 3,
        clientAttemptId: expect.any(String),
      }),
    )

    fireEvent.click(screen.getByRole('button', { name: 'Làm đề chính thức: Movers Test 1' }))
    expect(mocks.push).toHaveBeenCalledWith('/check-point/exam-m-1')

    fireEvent.click(screen.getByRole('button', { name: 'Vào bản đồ Movers (A1)' }))
    expect(mocks.push).toHaveBeenCalledWith('/testlevels/movers')

    fireEvent.click(screen.getByRole('button', { name: 'Thử Đề Demo: Đề Demo Cambridge' }))
    expect(mocks.push).toHaveBeenCalledWith('/check-point/demo')
  })

  it('loads questions from placement DB API, checks via /placement/check, and skips attempt save for guest', async () => {
    mocks.fetchPlacementQuestions.mockResolvedValue([
      {
        id: 'q-db-1',
        text: 'DB Question: What color is the clear sky?',
        options: ['Green', 'Blue', 'Red'],
      },
    ])
    mocks.checkPlacementAnswer.mockResolvedValue({
      correct: true,
      correctIndex: 1,
      explanation: 'Bầu trời quang mây có màu xanh dương (Blue).',
    })

    render(<PlacementTestView />)
    fireEvent.click(screen.getByText('Starters (Pre A1)'))

    expect(
      await screen.findByText('DB Question: What color is the clear sky?'),
    ).toBeInTheDocument()
    expect(mocks.fetchPlacementQuestions).toHaveBeenCalledWith('starters')

    fireEvent.click(screen.getByRole('button', { name: /Blue/ }))
    fireEvent.click(screen.getByRole('button', { name: /Kiểm tra/ }))

    expect(
      await screen.findByText('Bầu trời quang mây có màu xanh dương (Blue).'),
    ).toBeInTheDocument()
    expect(mocks.checkPlacementAnswer).toHaveBeenCalledWith('q-db-1', 1)

    fireEvent.click(screen.getByRole('button', { name: /Xem kết quả/ }))
    expect(screen.getByText('1/1')).toBeInTheDocument()
    expect(mocks.submitExamAttempt).not.toHaveBeenCalled()
  })

  it('renders English copy when locale is en', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale="en">
          <PlacementTestView />
        </SiteConfigProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByRole('heading', { name: 'Placement Test' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Choose Your Level' })).toBeInTheDocument()
    expect(screen.getByText('Trial Guest')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Take Official Demo Exam' })).toBeInTheDocument()
  })
})
