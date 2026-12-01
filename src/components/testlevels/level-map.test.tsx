import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { LevelMap } from '@/components/testlevels/level-map'
import { SiteConfigProvider } from '@/providers/site-config-provider'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/testlevels/movers',
}))

const mocks = vi.hoisted(() => ({
  historyCalls: [] as unknown[],
  historyData: [
    {
      id: 'att-42',
      kind: 'EXAM' as const,
      title: 'Movers Checkpoint 1',
      levelSlug: 'movers',
      score: 8,
      maxScore: 10,
      status: 'PASSED',
      correctCount: 8,
      totalQuestions: 10,
      timeSpentSec: 210,
      createdAt: '2026-11-29T10:00:00Z',
      detailUrl: '/check-point/result?attemptId=att-42&examId=exam-movers-1',
    },
  ],
}))

vi.mock('@/hooks', () => ({
  useMyHistory: (query: unknown) => {
    mocks.historyCalls.push(query)
    return { data: mocks.historyData, isPending: false, error: null }
  },
}))

describe('LevelMap student history progress', () => {
  afterEach(() => {
    cleanup()
    mocks.historyCalls.length = 0
  })

  it('queries history by levelSlug and renders completion badge linking to attempt result', () => {
    render(
      <LevelMap
        levelSlug="movers"
        level={{
          name: 'MOVERS',
          total: 9,
          unlocked: 2,
          mapBackground: '/clone-assets/exam/bg-map.73c46437.jpg',
          mobileBackground: '/clone-assets/exam/bg-back-m.1d28391b.png',
        }}
        exams={[
          {
            id: 'exam-movers-1',
            name: 'Movers Checkpoint 1',
            levelSlug: 'movers',
            levelName: 'MOVERS',
            order: 1,
            skills: ['listening', 'reading'],
          },
          {
            id: 'exam-movers-2',
            name: 'Movers Checkpoint 2',
            levelSlug: 'movers',
            levelName: 'MOVERS',
            order: 2,
            skills: ['speaking'],
          },
        ]}
      />,
    )

    expect(mocks.historyCalls).toContainEqual({ levelSlug: 'movers' })

    const examLink1 = screen.getByRole('link', { name: /Movers Checkpoint 1/ })
    expect(examLink1).toHaveAttribute('href', '/check-point/exam-movers-1')

    const badgeLink = screen.getByTitle('Xem kết quả: 8/10')
    expect(badgeLink).toHaveAttribute(
      'href',
      '/check-point/result?attemptId=att-42&examId=exam-movers-1',
    )
    expect(badgeLink).toHaveTextContent('8/10')

    const examLink2 = screen.getByRole('link', { name: /Movers Checkpoint 2/ })
    expect(examLink2).toHaveAttribute('href', '/check-point/exam-movers-2')
    expect(screen.getAllByTitle(/Xem kết quả:/)).toHaveLength(1)
    expect(screen.getAllByAltText('Bị khoá')).toHaveLength(7)
  })

  it('renders English locked and result labels when locale is en', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale="en">
          <LevelMap
            levelSlug="movers"
            level={{
              name: 'MOVERS',
              total: 9,
              unlocked: 2,
              mapBackground: '/clone-assets/exam/bg-map.73c46437.jpg',
              mobileBackground: '/clone-assets/exam/bg-back-m.1d28391b.png',
            }}
            exams={[
              {
                id: 'exam-movers-1',
                name: 'Movers Checkpoint 1',
                levelSlug: 'movers',
                levelName: 'MOVERS',
                order: 1,
                skills: ['listening', 'reading'],
              },
            ]}
          />
        </SiteConfigProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByTitle('View result: 8/10')).toBeInTheDocument()
    expect(screen.getAllByAltText('Locked')).toHaveLength(8)
  })
})
