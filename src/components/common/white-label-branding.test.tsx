import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AdminSidebar } from '@/components/admin/shell/admin-sidebar'
import { LearningGardenScene } from '@/components/auth/learning-garden-scene'
import { BottomNav } from '@/components/common/bottom-nav'
import { MobileNavDrawer } from '@/components/common/mobile-nav-drawer'
import { RankingTable } from '@/components/ranking/ranking-table'
import { SpeakingIntro } from '@/components/speaking/speaking-intro'
import { SpeakingPreview } from '@/components/speaking/speaking-preview'
import { WritingIntro } from '@/components/writing/writing-intro'
import { WritingReview } from '@/components/writing/writing-review'
import { mergeSiteConfig, resolveMapText, resolveSiteAsset } from '@/lib/site-config'

const customConfig = mergeSiteConfig({
  siteInfo: {
    siteName: 'Anh Ngữ Sao Mai',
    brandBadge: 'SAO MAI',
    tagline: 'Học Tiếng Anh Sáng Tạo',
    aiBrandName: 'Sao Mai AI',
    cmsLabel: 'Sao Mai CMS',
    copyright: '© 2026 Sao Mai Education',
  },
  contact: {
    hotline: '0909 777 888',
    zaloUrl: 'https://zalo.me/saomai',
    email: 'hello@saomai.edu.vn',
    facebookUrl: 'https://facebook.com/saomai',
    address: '99 Nguyễn Huệ, TP.HCM',
    supportHours: '08:00 - 20:00',
  },
  globalAssets: {
    logo: 'https://pub-123.r2.dev/saomai-logo.webp',
    mascot: 'https://pub-123.r2.dev/saomai-mascot.webp',
  },
})

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  open: vi.fn(),
  logout: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: mocks.push }),
}))

vi.mock('@/hooks', () => ({
  useLogout: () => ({ mutate: mocks.logout }),
}))

vi.mock('@/components/common/unread-badge', () => ({ UnreadBadge: () => <span /> }))
vi.mock('@/components/common/tasks-badge', () => ({ TasksBadge: () => null }))

vi.mock('@/providers/site-config-provider', () => ({
  useSiteConfig: () => ({
    config: customConfig,
    language: 'vi' as const,
    setLanguage: vi.fn(),
    resolveAsset: resolveSiteAsset,
    mapText: (key: string, vars?: Record<string, string | number>) =>
      resolveMapText(customConfig, key, 'vi', vars),
  }),
}))

describe('White-label CMS branding across components', () => {
  beforeEach(() => {
    mocks.push.mockReset()
    mocks.open.mockReset()
    vi.stubGlobal('open', mocks.open)
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('renders dynamic mascot, brandBadge, hotline tel link, and Zalo URL in BottomNav', () => {
    render(<BottomNav planets={[]} />)

    const mascotImg = screen.getByAltText('SAO MAI Mascot')
    expect(mascotImg).toHaveAttribute('src', 'https://pub-123.r2.dev/saomai-mascot.webp')
    expect(screen.getByText('SAO MAI')).toBeInTheDocument()

    const callLink = screen.getByRole('link', { name: /Hotline/i })
    expect(callLink).toHaveAttribute('href', 'tel:0909777888')

    fireEvent.click(screen.getByRole('button', { name: 'Chat hỗ trợ' }))
    expect(mocks.open).toHaveBeenCalledWith(
      'https://zalo.me/saomai',
      '_blank',
      'noopener,noreferrer',
    )
  })

  it('renders custom CMS logo and cmsLabel in AdminSidebar', () => {
    render(<AdminSidebar />)
    const logoImg = screen.getByAltText('Sao Mai CMS')
    expect(logoImg).toHaveAttribute('src', 'https://pub-123.r2.dev/saomai-logo.webp')
    expect(screen.getByText('Sao Mai')).toBeInTheDocument()
  })

  it('renders custom logo, siteName, contact block, and SupportInfoDialog in MobileNavDrawer', () => {
    render(
      <MobileNavDrawer
        isOpen
        onClose={vi.fn()}
        status="unauthenticated"
        user={null}
        onLogin={vi.fn()}
        onRegister={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    expect(screen.getByText('Anh Ngữ Sao Mai')).toBeInTheDocument()
    expect(screen.getByText('0909 777 888')).toBeInTheDocument()
    expect(screen.getByText('© 2026 Sao Mai Education')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Thông tin hỗ trợ/i }))
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('hello@saomai.edu.vn')).toBeInTheDocument()
    expect(within(dialog).getByText('99 Nguyễn Huệ, TP.HCM')).toBeInTheDocument()
    expect(within(dialog).getByText('08:00 - 20:00')).toBeInTheDocument()
  })

  it('renders custom brandBadge, tagline, aiBrandName across Auth, Speaking, Writing, and Ranking', () => {
    const { unmount } = render(<LearningGardenScene />)
    expect(screen.getByText('SAO MAI')).toBeInTheDocument()
    expect(screen.getByText('Học Tiếng Anh Sáng Tạo')).toBeInTheDocument()
    unmount()

    const speakingIntro = render(<SpeakingIntro name="Test 1" onStart={vi.fn()} />)
    expect(screen.getByText('Yêu cầu Sao Mai AI chấm bài')).toBeInTheDocument()
    speakingIntro.unmount()

    const speakingPreview = render(
      <SpeakingPreview
        attempt={{
          id: 'att-1',
          userName: 'An',
          flyerId: '101',
          testTitle: 'Speaking 1',
          testName: 'Speaking 1',
          diamond: 1,
          time: '10:00',
          parts: [],
          submittedAt: '2026-11-30',
        }}
      />,
    )
    expect(screen.getByText(/An · Anh Ngữ Sao Mai ID: 101/)).toBeInTheDocument()
    speakingPreview.unmount()

    const writingIntro = render(
      <WritingIntro
        test={{
          id: 'w1',
          name: 'Writing 1',
          attempt: {
            id: 'w1',
            headerBadge: 'FLYERS',
            headerTitle: 'Writing 1',
            badge: 'FLYERS',
            maxScore: 5,
            score: 5,
            prompt: { title: 'Part 7', instruction: 'Write', images: [], sampleAnswer: 'Hi' },
            userAnswer: 'Hi',
            feedback: { comment: 'Good', errors: 'None', tips: 'Keep going' },
            minutes: 10,
            submittedAt: '2026-11-30',
          },
        }}
        onStart={vi.fn()}
      />,
    )
    expect(screen.getByText(/Yêu cầu Sao Mai AI chấm bài trả điểm nhanh/)).toBeInTheDocument()
    writingIntro.unmount()

    const writingReview = render(
      <WritingReview
        attempt={{
          id: 'w1',
          headerBadge: 'FLYERS',
          headerTitle: 'Writing 1',
          badge: 'FLYERS',
          maxScore: 5,
          score: 5,
          prompt: { title: 'Part 7', instruction: 'Write', images: [], sampleAnswer: 'Hi' },
          userAnswer: 'Hi',
          feedback: { comment: 'Good', errors: 'None', tips: 'Keep going' },
          minutes: 10,
          submittedAt: '2026-11-30',
        }}
        onBack={vi.fn()}
        onRetake={vi.fn()}
        onExitReview={vi.fn()}
      />,
    )
    expect(screen.getByText('Nhận xét của Sao Mai AI')).toBeInTheDocument()
    writingReview.unmount()

    render(<RankingTable items={[]} />)
    expect(screen.getByText(/SAO MAI/)).toBeInTheDocument()
  })
})
