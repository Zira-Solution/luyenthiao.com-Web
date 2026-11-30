import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { SkillExamListView } from '@/components/exam/skill-exam-list-view'
import { DEMO_SPEAKING_TEST_PATH, DEMO_WRITE_TEST_PATH } from '@/constants'
import { SiteConfigProvider } from '@/providers/site-config-provider'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/write',
}))

describe('SkillExamListView', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders writing exams with level filter pills and real /write/:id links', () => {
    render(
      <SkillExamListView
        skill="writing"
        planets={[]}
        exams={[
          { id: 'w-1', name: 'Movers Writing #1', levelSlug: 'movers', levelName: 'MOVERS', skills: ['writing'], order: 1 },
          { id: 'w-2', name: 'Flyers Writing #1', levelSlug: 'flyers', levelName: 'FLYERS', skills: ['writing'], order: 2 },
        ]}
      />,
    )

    expect(screen.getByRole('link', { name: /Movers Writing #1/i })).toHaveAttribute('href', '/write/w-1')
    expect(screen.getByRole('link', { name: /Flyers Writing #1/i })).toHaveAttribute('href', '/write/w-2')
    expect(screen.getByRole('link', { name: /Làm bài Viết thử ngay/i })).toHaveAttribute(
      'href',
      DEMO_WRITE_TEST_PATH,
    )

    fireEvent.click(screen.getByRole('button', { name: /Flyers \(A2\)/i }))
    expect(screen.queryByRole('link', { name: /Movers Writing #1/i })).toBeNull()
    expect(screen.getByRole('link', { name: /Flyers Writing #1/i })).toBeInTheDocument()
  })

  it('shows demo speaking fallback when API list is null or empty', () => {
    render(<SkillExamListView skill="speaking" planets={[]} exams={null} />)
    expect(screen.getByRole('link', { name: /Mở bài Nói mẫu/i })).toHaveAttribute(
      'href',
      DEMO_SPEAKING_TEST_PATH,
    )
  })

  it('renders English copy when locale is en', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale="en">
          <SkillExamListView
            skill="writing"
            planets={[]}
            exams={[
              { id: 'w-1', name: 'Movers Writing #1', levelSlug: 'movers', levelName: 'MOVERS', skills: ['writing'], order: 1 },
            ]}
          />
        </SiteConfigProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByText('Writing Exam List')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Practice Writing Now/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'All (1)' })).toBeInTheDocument()
    expect(screen.getByText('Start practice')).toBeInTheDocument()
  })
})
