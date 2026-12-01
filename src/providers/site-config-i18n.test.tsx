import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { BottomNav } from '@/components/common/bottom-nav'
import { MobileNavDrawer } from '@/components/common/mobile-nav-drawer'
import { Topbar } from '@/components/common/topbar'
import { SiteConfigProvider } from '@/providers/site-config-provider'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}))

vi.mock('@/hooks', () => ({
  useLogout: () => ({ mutate: vi.fn() }),
}))

vi.mock('@/components/common/unread-badge', () => ({ UnreadBadge: () => null }))
vi.mock('@/components/common/tasks-badge', () => ({ TasksBadge: () => null }))
vi.mock('@/hooks/use-my-rank', () => ({
  useMyRank: () => ({ data: { totalPoints: 250, rank: 4 } }),
}))

function renderWithSiteConfig(ui: React.ReactNode, initialLocale: 'vi' | 'en' = 'vi') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale={initialLocale}>
        {ui}
      </SiteConfigProvider>
    </QueryClientProvider>,
  )
}

describe('next-intl VI/EN language switching across shell components', () => {
  beforeEach(() => {
    mocks.push.mockReset()
    mocks.refresh.mockReset()
    window.localStorage.clear()
    document.cookie = 'NEXT_LOCALE=; path=/; max-age=0'
    document.documentElement.lang = 'vi'
  })

  afterEach(() => {
    cleanup()
  })

  it('switches Topbar, BottomNav, and MobileNavDrawer live between VI and EN and persists cookie/storage', () => {
    renderWithSiteConfig(
      <>
        <Topbar />
        <BottomNav planets={[]} />
        <MobileNavDrawer
          isOpen
          onClose={vi.fn()}
          status="unauthenticated"
          user={null}
          onLogin={vi.fn()}
          onRegister={vi.fn()}
          onLogout={vi.fn()}
        />
      </>,
      'vi',
    )

    expect(screen.getAllByText('Thách đấu').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Luyện thi & Kỹ năng')).toBeInTheDocument()
    expect(screen.getByText('KIỂM TRA')).toBeInTheDocument()

    // Switch to EN via Topbar language toggle
    const enButtons = screen.getAllByRole('button', { name: /^en$/i })
    fireEvent.click(enButtons[0]!)

    expect(screen.getAllByText('Challenges').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Practice & Skills')).toBeInTheDocument()
    expect(screen.getByText('PLACEMENT')).toBeInTheDocument()
    expect(screen.getAllByText('RANK').length).toBeGreaterThanOrEqual(1)
    expect(window.localStorage.getItem('lta.site.lang')).toBe('en')
    expect(document.cookie).toContain('NEXT_LOCALE=en')
    expect(document.documentElement.lang).toBe('en')
    expect(mocks.refresh).toHaveBeenCalled()

    // Switch back to VI via MobileNavDrawer toggle
    const viButtons = screen.getAllByRole('button', { name: /^vi$/i })
    fireEvent.click(viButtons[viButtons.length - 1]!)

    expect(screen.getAllByText('Thách đấu').length).toBeGreaterThanOrEqual(2)
    expect(document.cookie).toContain('NEXT_LOCALE=vi')
    expect(document.documentElement.lang).toBe('vi')
  })
})
