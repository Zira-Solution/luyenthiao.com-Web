import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { ExamModeSelectModal } from '@/components/exam/exam-mode-select-modal'
import { LevelHeader } from '@/components/testlevels/level-header'
import { SiteConfigProvider } from '@/providers/site-config-provider'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/testlevels/movers',
}))

describe('ExamModeSelectModal & LevelHeader i18n', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders ExamModeSelectModal and LevelHeader in English when locale is en', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale="en">
          <LevelHeader levelName="MOVERS" examIds={['exam-1']} />
          <ExamModeSelectModal
            data={{
              level: 'movers',
              levelName: 'MOVERS',
              challengeNumber: 1,
              totalMinutes: 45,
              parts: [{ name: 'Listening', maxScore: 20, minutes: 25 }],
            }}
            onStart={vi.fn()}
          />
        </SiteConfigProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByRole('button', { name: 'Select random exam' })).toBeInTheDocument()
    expect(screen.getByAltText('Title ribbon')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
    expect(screen.getByText('Choose mode')).toBeInTheDocument()
    expect(screen.getByText('Mock Exam')).toBeInTheDocument()
    expect(screen.getByText('Practice')).toBeInTheDocument()
    expect(screen.getByText('Details')).toBeInTheDocument()
    expect(screen.getByText('Start')).toBeInTheDocument()
  })
})
