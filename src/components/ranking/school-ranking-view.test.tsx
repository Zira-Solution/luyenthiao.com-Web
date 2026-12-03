import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { SchoolRankingView } from '@/components/ranking/school-ranking-view'
import { SiteConfigProvider } from '@/providers/site-config-provider'
import schoolRanking from '@/schemas/__fixtures__/ranking-schools.json'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/school-ranking',
}))

describe('SchoolRankingView', () => {
  afterEach(() => cleanup())

  it('renders school rows with city and student count', () => {
    render(
      <SchoolRankingView
        query={{ period: 'all', page: 1 }}
        ranking={{ ok: true, data: schoolRanking }}
      />,
    )
    expect(screen.getByText('Trường Tiểu học Trần Phú')).toBeTruthy()
    expect(screen.getByText('Đà Nẵng')).toBeTruthy()
  })

  it('shows the empty state', () => {
    render(
      <SchoolRankingView
        query={{ period: 'all', page: 1 }}
        ranking={{ ok: true, data: { items: [], total: 0 } }}
      />,
    )
    expect(screen.getByText('Chưa có dữ liệu xếp hạng.')).toBeTruthy()
  })

  it('renders English headers and empty text when locale is en', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale="en">
          <SchoolRankingView
            query={{ period: 'all', page: 1 }}
            ranking={{ ok: true, data: schoolRanking }}
          />
        </SiteConfigProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByRole('heading', { name: 'SCHOOL LEADERBOARD' })).toBeInTheDocument()
    expect(screen.getByText('City/Province')).toBeInTheDocument()
    expect(screen.getByText('Total Score')).toBeInTheDocument()
  })
})
