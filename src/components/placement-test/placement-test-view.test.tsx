import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { PlacementTestView } from '@/components/placement-test/placement-test-view'
import { useAuthStore } from '@/store/auth-store'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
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

vi.mock('@/components/placement-test/placement-test-sound', () => ({
  playBeep: vi.fn(),
}))

describe('PlacementTestView BE integration', () => {
  beforeEach(() => {
    mocks.push.mockReset()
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

  it('shows authenticated user name and routes from result screen to official exam, map, and demo', () => {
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
      fireEvent.click(screen.getByRole('button', { name: new RegExp(answerText) }))
      fireEvent.click(screen.getByRole('button', { name: /Kiểm tra/ }))
      const nextBtn =
        idx === moversAnswers.length - 1
          ? screen.getByRole('button', { name: /Xem kết quả/ })
          : screen.getByRole('button', { name: /Câu tiếp theo/ })
      fireEvent.click(nextBtn)
    }

    expect(screen.getByText('3/3')).toBeInTheDocument()
    expect(screen.getByText('100% chính xác')).toBeInTheDocument()
    expect(screen.queryByText(/Coins/i)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Làm đề chính thức: Movers Test 1' }))
    expect(mocks.push).toHaveBeenCalledWith('/check-point/exam-m-1')

    fireEvent.click(screen.getByRole('button', { name: 'Vào bản đồ Movers (A1)' }))
    expect(mocks.push).toHaveBeenCalledWith('/testlevels/movers')

    fireEvent.click(screen.getByRole('button', { name: 'Thử Đề Demo: Đề Demo Cambridge' }))
    expect(mocks.push).toHaveBeenCalledWith('/check-point/demo')
  })
})
