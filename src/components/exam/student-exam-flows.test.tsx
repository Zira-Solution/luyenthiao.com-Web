import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ExamPlayer } from './exam-player'
import { ExamResultView } from './exam-result-view'
import { PartWrite } from './parts'
import { PartGapfill } from './parts/part-gapfill'
import { PartMatching } from './parts/part-matching'

import { LevelMap } from '@/components/testlevels'
import { computeManualMaxScore } from '@/lib/student-exam'
import { useAuthStore } from '@/store/auth-store'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  submitMutateAsync: vi.fn(),
  checkPartMutateAsync: vi.fn(),
  attempt: {
    id: 'att-1',
    examId: 'exam-99',
    levelSlug: 'flyers',
    examTitle: 'Flyers Real Exam 1',
    score: 12,
    total: 25,
    correctCount: 8,
    totalQuestions: 10,
    timeSpentSec: 180,
    createdAt: '2026-11-26T10:00:00Z',
    exam: { id: 'exam-99', name: 'Flyers Real Exam 1', levelSlug: 'flyers' },
    writingSubmissions: [
      {
        id: 'w-sub-1',
        partId: 'p-w',
        answerText: 'Sample essay',
        wordCount: 2,
        score: 4,
        status: 'GRADED' as const,
        feedback: { comment: 'Good vocabulary!', errors: '', tips: '' },
        submittedAt: '2026-11-26T10:00:00Z',
      },
    ],
    speakingSubmissions: [
      {
        id: 's-sub-1',
        partId: 'p-s',
        answers: {},
        status: 'PENDING' as const,
        submittedAt: '2026-11-26T10:00:00Z',
      },
    ],
  },
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, back: vi.fn() }),
  useSearchParams: () => new URLSearchParams('attemptId=att-1&examId=exam-99'),
}))

vi.mock('@/hooks/use-student-exams', () => ({
  useExamAttempt: () => ({ data: mocks.attempt, isLoading: false, error: null }),
  useSubmitExamAttempt: () => ({ mutateAsync: mocks.submitMutateAsync, isPending: false }),
  useCheckExamPart: () => ({ mutateAsync: mocks.checkPartMutateAsync, isPending: false }),
}))

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient()
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

describe('Sub-project A student exam components', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    useAuthStore.setState({ accessToken: null, user: null, status: 'idle' })
  })

  it('LevelMap links unlocked checkpoints to real DB exam UUIDs', () => {
    render(
      <LevelMap
        level={{
          name: 'FLYERS',
          total: 9,
          unlocked: 1,
          mapBackground: '/clone-assets/exam/bg-map.73c46437.jpg',
          mobileBackground: '/clone-assets/exam/bg-back-m.1d28391b.png',
        }}
        exams={[
          {
            id: 'real-uuid-1',
            name: 'Đề Flyers Thật 1',
            levelSlug: 'flyers',
            levelName: 'FLYERS',
            order: 1,
            skills: ['reading', 'writing'],
          },
        ]}
      />,
      { wrapper },
    )

    const link = screen.getByRole('link', { name: /Đề Flyers Thật 1/ })
    expect(link).toHaveAttribute('href', '/check-point/real-uuid-1')
    expect(screen.getAllByAltText(/\(khoá\)/)).toHaveLength(8)
  })

  it('PartWrite stays read-only preview by default and accepts interactive essay edits', () => {
    const onChange = vi.fn()
    const writePart = {
      id: 'p-w',
      kind: 'write' as const,
      title: 'Part 7 Writing',
      maxScore: 5,
      prompt: {
        title: 'Story',
        instruction: 'Write 20 words',
        images: [],
        sampleAnswer: 'Sample',
      },
      questions: [],
    }

    const { rerender } = render(
      <PartWrite part={writePart} structureName="RW" answers={{}} onChange={onChange} />,
    )
    expect(screen.getByText(/Học viên sẽ nhập bài viết tại đây/)).toBeInTheDocument()

    rerender(
      <PartWrite
        part={writePart}
        structureName="RW"
        answers={{ 'p-w': { essay: 'Two kids' } }}
        onChange={onChange}
        interactive
      />,
    )
    const box = screen.getByLabelText('Bài làm của bạn')
    expect(screen.getByText('2 từ')).toBeInTheDocument()
    fireEvent.change(box, { target: { value: 'Two kids camped' } })
    expect(onChange).toHaveBeenCalledWith('p-w', 'essay', 'Two kids camped')
  })

  it('ExamResultView renders server attempt, writing feedback, and speaking pending card', () => {
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 'tok',
      user: { id: 9, role: 'USER', username: 'minhan', fullName: 'Minh An' } as never,
    })

    render(<ExamResultView />, { wrapper })
    expect(screen.getByText('Minh An')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText(/Đã chấm: 4 điểm/)).toBeInTheDocument()
    expect(screen.getByText(/Nhận xét: Good vocabulary!/)).toBeInTheDocument()
    expect(screen.getByText('Chờ giáo viên chấm')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Xem đáp án/ }))
    expect(mocks.push).toHaveBeenCalledWith('/check-point/exam-99?attemptId=att-1&review=true')
  })

  it('ExamResultView renders preliminary AI score and feedback preview when submission is pending', () => {
    const prev = mocks.attempt
    mocks.attempt = {
      ...prev,
      writingSubmissions: [
        {
          id: 'w-sub-pending',
          partId: 'p-w',
          answerText: 'Pending AI text',
          wordCount: 3,
          score: null,
          status: 'PENDING' as const,
          feedback: null,
          aiScore: 4,
          aiFeedback: { comment: 'Clear topic sentence!', errors: '', tips: '' },
          submittedAt: '2026-11-26T10:00:00Z',
        } as never,
      ],
      speakingSubmissions: [
        {
          id: 's-sub-pending',
          partId: 'p-s',
          answers: {},
          status: 'PENDING' as const,
          aiScore: 8,
          aiFeedback: 'Good pronunciation and pacing.',
          submittedAt: '2026-11-26T10:00:00Z',
        } as never,
      ],
    }
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 'tok',
      user: { id: 9, role: 'USER', username: 'minhan', fullName: 'Minh An' } as never,
    })

    render(<ExamResultView />, { wrapper })
    expect(screen.getByText('Gợi ý AI: 4 điểm')).toBeInTheDocument()
    expect(screen.getByText('AI gợi ý: Clear topic sentence!')).toBeInTheDocument()
    expect(screen.getByText('Gợi ý AI: 8 điểm')).toBeInTheDocument()
    expect(screen.getByText('AI gợi ý: Good pronunciation and pacing.')).toBeInTheDocument()
    mocks.attempt = prev
  })

  it('computeManualMaxScore defaults speak parts to 10 and write parts to 5', () => {
    const score = computeManualMaxScore({
      id: 'ex-subj',
      name: 'Subjective Test',
      levelSlug: 'flyers',
      levelName: 'FLYERS',
      structures: [
        {
          id: 's1',
          name: 'Skills',
          minutes: 20,
          parts: [
            { id: 'w1', kind: 'write', title: 'Write', questions: [] },
            { id: 'sp1', kind: 'speak', title: 'Speak 1', questions: [] },
            { id: 'sp2', kind: 'speak', title: 'Speak 2', maxScore: 8, questions: [] },
          ],
        },
      ],
    })
    expect(score).toBe(23)
  })

  it('ExamResultView omits objective fraction on pure subjective attempts (totalQuestions = 0)', () => {
    const prev = mocks.attempt
    mocks.attempt = {
      ...prev,
      score: 4,
      total: 15,
      correctCount: 0,
      totalQuestions: 0,
    }
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 'tok',
      user: { id: 9, role: 'USER', username: 'minhan', fullName: 'Minh An' } as never,
    })

    render(<ExamResultView />, { wrapper })
    expect(screen.queryByText(/câu trắc nghiệm đúng/)).toBeNull()
    mocks.attempt = prev
  })

  it('ExamResultView computes per-structure shields via gradeExam when exam.data is present', () => {
    const prev = mocks.attempt
    mocks.attempt = {
      ...prev,
      score: 3,
      total: 4,
      correctCount: 3,
      totalQuestions: 4,
      writingSubmissions: [],
      speakingSubmissions: [],
      data: {
        answers: {
          'p-l': { ql1: 'A', ql2: 'WRONG' },
          'p-rw': { qr1: 'YES', qr2: 'YES' },
        },
      },
      exam: {
        id: 'exam-99',
        name: 'Movers Real',
        levelSlug: 'movers',
        data: {
          structures: [
            {
              id: 's-l',
              name: 'Listening',
              minutes: 15,
              parts: [
                {
                  id: 'p-l',
                  kind: 'multichoice',
                  title: 'Part 1',
                  questions: [
                    {
                      id: 'ql1',
                      correctLabel: 'A',
                      options: [{ label: 'A', content: 'A' }],
                      details: [],
                    },
                    {
                      id: 'ql2',
                      correctLabel: 'A',
                      options: [{ label: 'A', content: 'A' }],
                      details: [],
                    },
                  ],
                },
              ],
            },
            {
              id: 's-rw',
              name: 'Reading & Writing',
              minutes: 20,
              parts: [
                {
                  id: 'p-rw',
                  kind: 'multichoice',
                  title: 'Part 2',
                  questions: [
                    {
                      id: 'qr1',
                      correctLabel: 'YES',
                      options: [{ label: 'YES', content: 'YES' }],
                      details: [],
                    },
                    {
                      id: 'qr2',
                      correctLabel: 'YES',
                      options: [{ label: 'YES', content: 'YES' }],
                      details: [],
                    },
                  ],
                },
              ],
            },
          ],
        },
      },
    } as never
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 'tok',
      user: { id: 9, role: 'USER', username: 'minhan', fullName: 'Minh An' } as never,
    })

    render(<ExamResultView />, { wrapper })
    expect(screen.getByTestId('rw-shields')).toHaveAttribute('data-shields', '5')
    expect(screen.getByTestId('listening-shields')).toHaveAttribute('data-shields', '3')
    mocks.attempt = prev
  })

  it('practiceMode trên ExamPlayer kiểm tra đáp án từng phần qua API và cho làm lại mà không nộp bài sớm', async () => {
    mocks.submitMutateAsync.mockReset()
    mocks.checkPartMutateAsync.mockReset()
    mocks.checkPartMutateAsync.mockResolvedValue({
      byKey: {
        q1: { status: 'wrong', correctAnswers: ['A'] },
      },
      partScore: { correct: 0, total: 1 },
    })

    const strippedExam = {
      id: 'exam-live-1',
      name: 'Flyers Practice',
      levelSlug: 'flyers',
      levelName: 'Flyers',
      structures: [
        {
          id: 's1',
          name: 'Reading & Writing',
          minutes: 20,
          parts: [
            {
              id: 'p1',
              kind: 'multichoice' as const,
              title: 'Choose the best reply',
              questions: [
                {
                  id: 'q1',
                  title: 'Hello!',
                  isExample: false,
                  correctLabel: null,
                  options: [],
                  details: [
                    {
                      id: 'd1',
                      label: 'A',
                      text: 'Hi there!',
                      answer: null,
                      correctAnswers: [],
                      options: [],
                    },
                    {
                      id: 'd2',
                      label: 'B',
                      text: 'Yesterday',
                      answer: null,
                      correctAnswers: [],
                      options: [],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    }

    render(<ExamPlayer exam={strippedExam} mode="exam" practiceMode onExit={vi.fn()} />, { wrapper })

    fireEvent.click(screen.getByRole('button', { name: /B\.\s*Yesterday/i }))
    fireEvent.click(screen.getByRole('button', { name: /Kiểm tra đáp án/i }))

    expect(await screen.findByText('0/1 đúng')).toBeInTheDocument()
    expect(mocks.checkPartMutateAsync).toHaveBeenCalledWith({
      examId: 'exam-live-1',
      partId: 'p1',
      answers: { q1: 'B' },
      isDemo: false,
    })
    expect(mocks.submitMutateAsync).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /A\.\s*Hi there!/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /A\.\s*Hi there!/i })).toHaveClass('border-emerald-500')
    expect(screen.getByRole('button', { name: /B\.\s*Yesterday/i })).toHaveClass('border-rose-500')

    fireEvent.click(screen.getByRole('button', { name: /Làm lại phần này/i }))
    expect(screen.queryByText('0/1 đúng')).toBeNull()
    expect(screen.getByRole('button', { name: /A\.\s*Hi there!/i })).not.toBeDisabled()
  })

  it('PartGapfill renders inline inputs by position when detail.label is empty', () => {
    const onChange = vi.fn()
    render(
      <PartGapfill
        part={{
          id: 'p-gf',
          kind: 'gapfill',
          title: 'Fill blanks',
          questions: [
            {
              id: 'q-gf',
              isExample: false,
              promptHtml: 'I go to {{1}} and study {{2}}.',
              details: [
                { id: 'd1', label: '', correctAnswers: ['school'] },
                { id: 'd2', label: '', correctAnswers: ['English'] },
              ],
            },
          ],
        }}
        structureName="Reading & Writing"
        answers={{}}
        onChange={onChange}
      />,
    )

    const inputs = screen.getAllByRole('textbox')
    expect(inputs).toHaveLength(2)
    fireEvent.change(inputs[0]!, { target: { value: 'school' } })
    expect(onChange).toHaveBeenCalledWith('p-gf', 'd1', 'school')
  })

  it('PartMatching renders per-detail options when wordBox is empty', () => {
    const onChange = vi.fn()
    render(
      <PartMatching
        part={{
          id: 'p-mt',
          kind: 'matching',
          title: 'Match places',
          questions: [
            {
              id: 'q-mt',
              isExample: false,
              details: [
                {
                  id: 'd-mt-1',
                  label: 'Swim here',
                  correctAnswers: ['Swimming pool'],
                  options: ['Swimming pool', 'Library', 'Cinema'],
                },
              ],
            },
          ],
        }}
        structureName="Reading"
        answers={{}}
        onChange={onChange}
      />,
    )

    const select = screen.getByRole('combobox')
    expect(screen.getByRole('option', { name: 'Swimming pool' })).toBeInTheDocument()
    fireEvent.change(select, { target: { value: 'Swimming pool' } })
    expect(onChange).toHaveBeenCalledWith('p-mt', 'd-mt-1', 'Swimming pool')
  })
})
