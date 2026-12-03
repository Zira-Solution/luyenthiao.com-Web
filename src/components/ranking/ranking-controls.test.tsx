import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { Pagination } from '@/components/ranking/ranking-controls'
import { SiteConfigProvider } from '@/providers/site-config-provider'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/ranking',
}))

describe('Pagination', () => {
  afterEach(() => cleanup())

  it('hides "Trang trước" on the first page and keeps the school filter', () => {
    render(
      <Pagination base="/ranking" query={{ period: 'all', page: 1, schoolId: 4 }} total={120} />,
    )
    expect(screen.queryByText('Trang trước')).toBeNull()
    expect(screen.getByText('Trang sau').closest('a')?.getAttribute('href')).toBe(
      '/ranking?school=4&page=2',
    )
    expect(screen.getByText('Trang 1/3')).toBeTruthy()
  })

  it('hides "Trang sau" on the last page', () => {
    render(<Pagination base="/ranking" query={{ period: 'all', page: 3 }} total={120} />)
    expect(screen.queryByText('Trang sau')).toBeNull()
    expect(screen.getByText('Trang trước')).toBeTruthy()
  })

  it('still offers a way back when the page is past the end', () => {
    render(<Pagination base="/ranking" query={{ period: 'all', page: 9 }} total={10} />)
    expect(screen.getByText('Trang trước').closest('a')?.getAttribute('href')).toBe('/ranking')
  })

  it('renders nothing when everything fits on the first page', () => {
    const { container } = render(
      <Pagination base="/ranking" query={{ period: 'all', page: 1 }} total={10} />,
    )
    expect(container.firstChild).toBeNull()
  })

  it('renders English pagination controls when locale is en', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale="en">
          <Pagination base="/ranking" query={{ period: 'all', page: 2 }} total={120} />
        </SiteConfigProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByText('Previous page')).toBeInTheDocument()
    expect(screen.getByText('Next page')).toBeInTheDocument()
    expect(screen.getByText('Page 2/3')).toBeInTheDocument()
  })
})
