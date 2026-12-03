import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { MyRankCard } from '@/components/ranking/my-rank-card'
import { SiteConfigProvider } from '@/providers/site-config-provider'
import rankingMe from '@/schemas/__fixtures__/ranking-me.json'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/ranking',
}))

const auth = { status: 'unauthenticated' }
const rank: { data: unknown; isPending: boolean; error: unknown } = {
  data: undefined,
  isPending: false,
  error: null,
}
vi.mock('@/store/auth-store', () => ({
  useAuthStore: (select: (s: { status: string }) => unknown) => select(auth),
}))
vi.mock('@/hooks/use-my-rank', () => ({ useMyRank: () => rank }))

describe('MyRankCard', () => {
  afterEach(() => {
    cleanup()
    rank.data = undefined
    rank.isPending = false
    rank.error = null
  })

  it('invites a guest to log in', () => {
    auth.status = 'unauthenticated'
    render(<MyRankCard period="all" />)
    expect(
      screen.getByText('Đăng nhập để xem hạng của bạn').closest('a')?.getAttribute('href'),
    ).toBe('/login?redirect=%2Franking')
  })

  it('shows loading and no guest link while the session is unresolved', () => {
    auth.status = 'idle'
    render(<MyRankCard period="all" />)
    expect(screen.getByText('Đang tải hạng của bạn…')).toBeTruthy()
    expect(screen.queryByText('Đăng nhập để xem hạng của bạn')).toBeNull()
  })

  it('shows the signed-in student their own rank', () => {
    auth.status = 'authenticated'
    rank.data = rankingMe
    render(<MyRankCard period="all" />)
    expect(screen.getByText('Hạng của bạn: #5 · Nguyễn Minh An · 40 điểm')).toBeTruthy()
  })

  it('shows loading for the signed-in query', () => {
    auth.status = 'authenticated'
    rank.isPending = true
    render(<MyRankCard period="all" />)
    expect(screen.getByText('Đang tải hạng của bạn…')).toBeTruthy()
  })

  it('shows the error message', () => {
    auth.status = 'authenticated'
    rank.error = new Error('Boom')
    render(<MyRankCard period="all" />)
    expect(screen.getByText('Boom')).toBeTruthy()
  })

  it('renders English copy when locale is en', () => {
    auth.status = 'authenticated'
    rank.data = rankingMe
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale="en">
          <MyRankCard period="all" />
        </SiteConfigProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByText('Your rank: #5 · Nguyễn Minh An · 40 pts')).toBeInTheDocument()
  })
})
