import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { ChallengeLobbyView } from '@/components/challenges/challenge-lobby-view'
import { ChallengeQuestionCard } from '@/components/challenges/challenge-question-card'
import { ChallengeResultView } from '@/components/challenges/challenge-result-view'
import { ChallengeRoomView } from '@/components/challenges/challenge-room-view'
import { SiteConfigProvider } from '@/providers/site-config-provider'
import type { ClientQuestion } from '@/schemas/challenge'
import { useAuthStore } from '@/store/auth-store'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  socketHandlers: new Map<string, Set<(...args: unknown[]) => void>>(),
  socketEmit: vi.fn(),
  socketConnected: false,
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
}))

vi.mock('@/lib/challenge-socket', () => {
  const fakeSocket = {
    get connected() {
      return mocks.socketConnected
    },
    emit: (...args: unknown[]) => mocks.socketEmit(...args),
    on: (event: string, cb: (...args: unknown[]) => void) => {
      if (!mocks.socketHandlers.has(event)) mocks.socketHandlers.set(event, new Set())
      mocks.socketHandlers.get(event)!.add(cb)
    },
    off: (event: string, cb: (...args: unknown[]) => void) => {
      mocks.socketHandlers.get(event)?.delete(cb)
    },
    disconnect: vi.fn(),
    connect: vi.fn(),
    auth: {},
  }
  return {
    getSharedChallengeSocket: () => fakeSocket,
    updateChallengeSocketToken: vi.fn(),
    createChallengeSocket: () => fakeSocket,
  }
})

vi.mock('@/hooks', () => ({
  usePublicExams: () => ({
    data: [
      {
        id: 'ex-1',
        name: 'Flyers Practice #1',
        levelSlug: 'flyers',
        levelName: 'FLYERS',
        skills: ['general'],
        order: 1,
      },
      {
        id: 'ex-w',
        name: 'Writing Only',
        levelSlug: 'flyers',
        levelName: 'FLYERS',
        skills: ['writing'],
        order: 2,
      },
    ],
    isPending: false,
  }),
  useChallengeHistory: () => ({
    data: [
      {
        resultId: 'res-abc',
        code: 'ZZ99KK',
        title: 'Flyers Speedrun',
        levelSlug: 'flyers',
        examId: 'ex-1',
        playedAt: '2026-11-26T09:00:00.000Z',
        totalQuestions: 5,
        myScore: 4,
        myRank: 1,
        playerCount: 2,
      },
    ],
    isPending: false,
  }),
  useChallengeResult: () => ({
    data: {
      id: 'res-abc',
      roomId: 'room-1',
      code: 'ZZ99KK',
      levelSlug: 'flyers',
      examId: 'ex-1',
      title: 'Flyers Speedrun',
      totalQuestions: 5,
      winnerId: 'p1',
      playedAt: '2026-11-26T09:00:00.000Z',
      players: [
        { id: 'p1', name: 'Minh', isBot: false, userId: 99, score: 5 },
        { id: 'p2', name: 'Bot Mây', isBot: true, userId: null, score: 3 },
      ],
    },
    isPending: false,
    error: null,
  }),
}))

describe('Challenge UI views', () => {
  beforeEach(() => {
    mocks.push.mockReset()
    mocks.replace.mockReset()
    mocks.socketEmit.mockReset()
    mocks.socketHandlers.clear()
    mocks.socketConnected = false
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 'jwt',
      user: { id: 99, role: 'USER', username: 'minh', fullName: 'Minh' } as never,
    })
  })

  afterEach(() => {
    cleanup()
    useAuthStore.setState({ status: 'idle', accessToken: null, user: null })
  })

  it('ChallengeLobbyView filters out writing/speaking exams, shows history, and joins room by code', () => {
    render(<ChallengeLobbyView planets={[]} initialSlug="flyers" />)

    expect(screen.getByText('Flyers Practice #1 (Flyers (A2))')).toBeInTheDocument()
    expect(screen.queryByText(/Writing Only/)).toBeNull()
    expect(screen.getByText('Flyers Speedrun')).toBeInTheDocument()
    expect(screen.getByText('Hạng #1')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Mã phòng thi đấu'), {
      target: { value: 'ab12cd' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Tham Gia Ngay/i }))
    expect(mocks.push).toHaveBeenCalledWith('/challenges/room/AB12CD')
  })

  it('ChallengeLobbyView restricts maxPlayers to 2-4 and refuses cross-level exam fallback', () => {
    render(<ChallengeLobbyView planets={[]} initialSlug="movers" />)

    const maxSelect = screen.getByLabelText('Số người tối đa') as HTMLSelectElement
    const optionValues = Array.from(maxSelect.options).map((o) => o.value)
    expect(optionValues).toEqual(['2', '3', '4'])

    const examSelect = screen.getByLabelText('Chọn đề thi đấu') as HTMLSelectElement
    expect(examSelect.value).toBe('')
    expect(screen.queryByText(/Flyers Practice #1/)).toBeNull()
    expect(screen.getByText(/Chưa có đề trắc nghiệm ở cấp độ/)).toBeInTheDocument()
  })

  it('ChallengeQuestionCard renders multichoice & gapfill safely and emits detail updates', () => {
    const onChangeDetail = vi.fn()
    const q: ClientQuestion = {
      id: 'q1',
      kind: 'multichoice',
      title: 'Chọn từ đúng',
      promptHtml: '<p>Look at the picture</p>',
      details: [{ id: 'd1', label: 'The cat is ...', options: ['sleeping', 'running'] }],
    }
    const { rerender } = render(
      <ChallengeQuestionCard
        question={q}
        index={0}
        total={2}
        answers={{}}
        onChangeDetail={onChangeDetail}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'sleeping' }))
    expect(onChangeDetail).toHaveBeenCalledWith('d1', 'sleeping')

    const gf: ClientQuestion = {
      id: 'q2',
      kind: 'gapfill',
      title: 'Điền chỗ trống',
      promptHtml: '<p>She eats an {{1}}.</p>',
      details: [{ id: 'g1' }],
    }
    rerender(
      <ChallengeQuestionCard
        question={gf}
        index={1}
        total={2}
        answers={{}}
        onChangeDetail={onChangeDetail}
      />,
    )
    fireEvent.change(screen.getByLabelText('Ô trống 1'), { target: { value: 'apple' } })
    expect(onChangeDetail).toHaveBeenCalledWith('g1', 'apple')
  })

  it('ChallengeResultView highlights current player & displays final scoreboard', () => {
    render(<ChallengeResultView id="res-abc" />)
    expect(screen.getByText('Minh')).toBeInTheDocument()
    expect(screen.getByText('Bạn')).toBeInTheDocument()
    expect(screen.getByText('Bot Mây')).toBeInTheDocument()
    expect(screen.getByText('5 điểm')).toBeInTheDocument()
  })

  it('renders ChallengeLobbyView, ChallengeQuestionCard, and ChallengeResultView in English when locale is en', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const q: ClientQuestion = {
      id: 'q1',
      kind: 'multichoice',
      title: 'Pick word',
      promptHtml: '<p>Look</p>',
      details: [{ id: 'd1', label: 'The cat is ...', options: ['sleeping'] }],
    }
    const gf: ClientQuestion = {
      id: 'q2',
      kind: 'gapfill',
      title: 'Fill blank',
      promptHtml: '<p>She eats an {{1}}.</p>',
      details: [{ id: 'g1' }],
    }

    render(
      <QueryClientProvider client={qc}>
        <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale="en">
          <ChallengeLobbyView planets={[]} initialSlug="flyers" />
          <ChallengeQuestionCard
            question={q}
            index={0}
            total={2}
            answers={{}}
            onChangeDetail={vi.fn()}
          />
          <ChallengeQuestionCard
            question={gf}
            index={1}
            total={2}
            answers={{}}
            onChangeDetail={vi.fn()}
          />
          <ChallengeResultView id="res-abc" />
        </SiteConfigProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByLabelText('Room Code')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Join Now/i })).toBeInTheDocument()
    expect(screen.getByLabelText('Max Players')).toBeInTheDocument()
    expect(screen.getByLabelText('Select Exam')).toBeInTheDocument()
    expect(screen.getByText('Rank #1')).toBeInTheDocument()
    expect(screen.getByText('Question 1/2')).toBeInTheDocument()
    expect(screen.getByText('Multiple Choice')).toBeInTheDocument()
    expect(screen.getByText('Gap Fill')).toBeInTheDocument()
    expect(screen.getByLabelText('Blank 1')).toBeInTheDocument()
    expect(screen.getByText('You')).toBeInTheDocument()
    expect(screen.getByText('5 pts')).toBeInTheDocument()
  })

  it('ChallengeLobbyView requires 6-character code and supports level aliases', () => {
    render(<ChallengeLobbyView planets={[]} initialSlug="candy" />)
    fireEvent.change(screen.getByLabelText('Mã phòng thi đấu'), {
      target: { value: 'AB1' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Tham Gia Ngay/i }))
    expect(screen.getByRole('alert')).toHaveTextContent('6')
    expect(mocks.push).not.toHaveBeenCalled()
  })

  it('ChallengeQuestionCard renders media, gapfill select options, and spatial color dragdrop', () => {
    const onChangeDetail = vi.fn()
    const dd: ClientQuestion = {
      id: 'q-dd',
      kind: 'dragdrop',
      title: 'Kéo thả màu',
      promptHtml: '/clone-assets/test/scene.png',
      audioUrl: '/clone-assets/test/audio.mp3',
      wordBox: [{ label: '#ff0000' }, { label: 'Ben' }],
      details: [
        { id: 'slot1', box: { left: '10%', top: '20%', width: '20%', height: '10%' } },
        { id: 'slot2', box: { left: '50%', top: '20%', width: '20%', height: '10%' } },
      ],
    }
    const { rerender } = render(
      <ChallengeQuestionCard
        question={dd}
        index={0}
        total={2}
        answers={{ slot1: '#ff0000' }}
        onChangeDetail={onChangeDetail}
      />,
    )
    expect(screen.getByLabelText('Audio câu hỏi')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Red' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Ben' }))
    fireEvent.click(screen.getByRole('button', { name: 'Vị trí 2:' }))
    expect(onChangeDetail).toHaveBeenCalledWith('slot2', 'Ben')

    const gfSelect: ClientQuestion = {
      id: 'q-gf-select',
      kind: 'gapfill',
      title: 'Chọn từ',
      promptHtml: '<p>There {{1}} a dog.</p>',
      details: [{ id: 'g1', label: '1', options: ['is', 'are'] }],
    }
    rerender(
      <ChallengeQuestionCard
        question={gfSelect}
        index={1}
        total={2}
        answers={{}}
        onChangeDetail={onChangeDetail}
      />,
    )
    fireEvent.change(screen.getByRole('combobox', { name: 'Ô trống 1' }), {
      target: { value: 'is' },
    })
    expect(onChangeDetail).toHaveBeenCalledWith('g1', 'is')
  })

  it('renders ChallengeRoomView loading & waiting state with start guard in English when locale is en', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale="en">
          <ChallengeRoomView code="ab12cd" />
        </SiteConfigProvider>
      </QueryClientProvider>,
    )
    expect(screen.getByText(/Loading battle room/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Leave room/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Copy code/i })).toBeInTheDocument()

    act(() => {
      for (const cb of mocks.socketHandlers.get('room:state') ?? []) {
        cb({
          code: 'AB12CD',
          status: 'waiting',
          levelSlug: 'flyers',
          examId: 'ex-1',
          title: 'Flyers Clash',
          maxPlayers: 4,
          totalQuestions: 5,
          players: [{ id: 'p1', userId: 99, name: 'Minh', isBot: false, isHost: true, score: 0 }],
        })
      }
    })
    expect(screen.getByText(/Waiting Room \(1\/4\)/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Start Match/i })).toBeDisabled()
  })
})
