import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { NavCoinCard, NavRankCard } from '@/components/common/nav-rank-stats'
import { TasksBadge } from '@/components/common/tasks-badge'
import { ROUTES } from '@/constants'
import { useAuthStore } from '@/store/auth-store'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  rankData: undefined as { rank: number; fullName: string; totalPoints: number } | undefined,
  tasksData: undefined as { id: number; done: boolean; claimed: boolean }[] | undefined,
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
}))

vi.mock('@/hooks/use-my-rank', () => ({
  useMyRank: () => ({ data: mocks.rankData }),
}))

vi.mock('@/hooks/use-tasks', () => ({
  useMyTasks: () => ({ data: mocks.tasksData }),
}))

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient()
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

describe('NavRankCards & TasksBadge', () => {
  beforeEach(() => {
    mocks.push.mockReset()
    mocks.rankData = undefined
    mocks.tasksData = undefined
  })

  afterEach(() => {
    cleanup()
    useAuthStore.setState({ status: 'idle', accessToken: null, user: null })
  })

  it('shows COIN 0 and HẠNG — for guests, and formatted points + #rank for authenticated users', () => {
    useAuthStore.setState({ status: 'unauthenticated', accessToken: null, user: null })
    const guestView = render(
      <>
        <NavCoinCard />
        <NavRankCard />
      </>,
      { wrapper },
    )
    expect(screen.getByLabelText('COIN: 0')).toBeInTheDocument()
    expect(screen.getByLabelText('HẠNG: —')).toBeInTheDocument()
    expect(screen.queryByText(/KIM CƯƠNG/i)).toBeNull()
    guestView.unmount()

    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 'jwt',
      user: { id: 1, role: 'USER' } as never,
    })
    mocks.rankData = { rank: 4, fullName: 'Minh An', totalPoints: 1250 }
    render(
      <>
        <NavCoinCard />
        <NavRankCard />
      </>,
      { wrapper },
    )
    const coinBtn = screen.getByLabelText('COIN: 1.250')
    expect(coinBtn).toBeInTheDocument()
    expect(screen.getByLabelText('HẠNG: #4')).toBeInTheDocument()
    coinBtn.click()
    expect(mocks.push).toHaveBeenCalledWith(ROUTES.RANKING)
  })

  it('shows TasksBadge only when claimable tasks exist (done && !claimed) and caps at 9+', () => {
    mocks.tasksData = [
      { id: 1, done: true, claimed: true },
      { id: 2, done: false, claimed: false },
    ]
    const emptyView = render(<TasksBadge />)
    expect(screen.queryByRole('status')).toBeNull()
    emptyView.unmount()

    mocks.tasksData = [
      { id: 1, done: true, claimed: false },
      { id: 2, done: true, claimed: false },
      { id: 3, done: false, claimed: false },
    ]
    const twoView = render(<TasksBadge />)
    expect(screen.getByRole('status')).toHaveTextContent('2')
    twoView.unmount()

    mocks.tasksData = Array.from({ length: 11 }, (_, i) => ({
      id: i + 1,
      done: true,
      claimed: false,
    }))
    render(<TasksBadge variant="inline" />)
    expect(screen.getByRole('status')).toHaveTextContent('9+')
  })
})
