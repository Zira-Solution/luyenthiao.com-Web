import { describe, expect, it, vi } from 'vitest'

import { mergeSiteConfig } from '@/lib/site-config'
import { buildPageMetadata, buildRootMetadata, fetchPageSiteMetadata } from '@/lib/site-metadata'

vi.mock('@/lib/api/public-site-config', () => ({
  fetchPublicSiteConfigSsr: vi.fn(),
}))

vi.mock('@/lib/api/public', () => ({
  getPublicExams: vi.fn().mockResolvedValue({ ok: false }),
}))

vi.mock('@/components/exam', () => ({
  ExamCheckpoint: () => null,
}))

vi.mock('@/components/writing', () => ({
  WritingFlowRoute: () => null,
}))

describe('site-metadata helpers', () => {
  it('builds root Metadata dynamically from SiteConfig seo, siteInfo, and globalAssets', () => {
    const cfg = mergeSiteConfig({
      siteInfo: {
        siteName: 'Anh Ngữ Sao Mai',
        brandBadge: 'SAO MAI',
        tagline: 'Học vui',
        aiBrandName: 'Sao Mai AI',
        cmsLabel: 'Sao Mai CMS',
        copyright: '© 2026 Sao Mai',
      },
      seo: {
        defaultTitle: 'Anh Ngữ Sao Mai - Trang chủ',
        titleTemplate: '%s | Sao Mai',
        description: 'Mô tả SEO tùy chỉnh',
        keywords: ['anh ngu sao mai', 'cambridge'],
        ogImage: 'https://pub-123.r2.dev/og.webp',
      },
      globalAssets: {
        logo: 'https://pub-123.r2.dev/logo.webp',
        favicon: 'https://pub-123.r2.dev/favicon.ico',
      },
    })

    const meta = buildRootMetadata(cfg)
    expect(meta.title).toEqual({
      default: 'Anh Ngữ Sao Mai - Trang chủ',
      template: '%s | Sao Mai',
    })
    expect(meta.description).toBe('Mô tả SEO tùy chỉnh')
    expect(meta.keywords).toEqual(['anh ngu sao mai', 'cambridge'])
    expect(meta.icons).toEqual({
      icon: 'https://pub-123.r2.dev/favicon.ico',
      apple: 'https://pub-123.r2.dev/favicon.ico',
    })
    expect(meta.openGraph).toMatchObject({
      siteName: 'Anh Ngữ Sao Mai',
      title: 'Anh Ngữ Sao Mai - Trang chủ',
      description: 'Mô tả SEO tùy chỉnh',
      images: [{ url: 'https://pub-123.r2.dev/og.webp' }],
    })
  })

  it('ignores unsafe favicon/ogImage protocols and merges child page keywords without losing CMS keywords', () => {
    const cfg = mergeSiteConfig({
      seo: {
        defaultTitle: 'BrandX',
        titleTemplate: 'BrandX',
        description: 'Desc',
        keywords: ['brandx', 'luyen thi'],
        ogImage: 'javascript:alert(1)',
      },
      globalAssets: {
        logo: '/clone-assets/logo.46df16c4.webp',
        favicon: 'data:text/html,<script>',
      },
    })

    const rootMeta = buildRootMetadata(cfg)
    expect(rootMeta.title).toEqual({ default: 'BrandX', template: '%s | BrandX' })
    expect(rootMeta.icons).toEqual({
      icon: '/clone-assets/logo.46df16c4.webp',
      apple: '/clone-assets/logo.46df16c4.webp',
    })
    expect(rootMeta.openGraph).toMatchObject({
      images: [{ url: '/clone-assets/logo.46df16c4.webp' }],
    })

    const childMeta = buildPageMetadata(cfg, {
      title: 'Lịch sử làm bài',
      description: 'Xem kết quả trên {siteName}',
      keywords: ['lịch sử', 'brandx'],
      canonical: '/history',
    })
    expect(childMeta.keywords).toEqual(['lịch sử', 'brandx', 'luyen thi'])
    expect(childMeta.description).toBe('Xem kết quả trên luyenthiao.com')
    expect(childMeta.openGraph).toMatchObject({
      title: 'Lịch sử làm bài | BrandX',
    })
  })

  it('fetchPageSiteMetadata loads SSR config cleanly', async () => {
    const { fetchPublicSiteConfigSsr } = await import('@/lib/api/public-site-config')
    vi.mocked(fetchPublicSiteConfigSsr).mockResolvedValue(
      mergeSiteConfig({
        siteInfo: {
          siteName: 'Center A',
          brandBadge: 'CA',
          tagline: '',
          aiBrandName: '',
          cmsLabel: '',
          copyright: '',
        },
        seo: {
          defaultTitle: 'Center A',
          titleTemplate: '%s | Center A',
          description: 'Desc',
          keywords: ['ca'],
          ogImage: '',
        },
      }),
    )

    const meta = await fetchPageSiteMetadata({
      title: 'Bảng xếp hạng',
      description: 'Top học viên {siteName}',
      canonical: '/ranking',
    })
    expect(meta.description).toBe('Top học viên Center A')
    expect(meta.openGraph).toMatchObject({ title: 'Bảng xếp hạng | Center A' })
  })

  it('check-point and write dynamic routes resolve siteName dynamically from SiteConfig', async () => {
    const { fetchPublicSiteConfigSsr } = await import('@/lib/api/public-site-config')
    vi.mocked(fetchPublicSiteConfigSsr).mockResolvedValue(
      mergeSiteConfig({
        siteInfo: {
          siteName: 'Trung Tâm ABC',
          brandBadge: 'ABC',
          tagline: '',
          aiBrandName: '',
          cmsLabel: '',
          copyright: '',
        },
        seo: {
          defaultTitle: 'Trung Tâm ABC',
          titleTemplate: '%s | ABC',
          description: 'Desc',
          keywords: ['abc-keyword'],
          ogImage: '',
        },
      }),
    )

    const [{ generateMetadata: genCheckpoint }, { generateMetadata: genWrite }] = await Promise.all([
      import('@/app/check-point/[id]/page'),
      import('@/app/write/[slug]/page'),
    ])

    const demoMeta = await genCheckpoint({ params: Promise.resolve({ id: 'demo' }) })
    expect(demoMeta.description).toContain('Trung Tâm ABC')
    expect(demoMeta.description).not.toContain('Luyenthiao')
    expect(demoMeta.keywords).toContain('abc-keyword')

    const writeMeta = await genWrite({ params: Promise.resolve({ slug: 'ex-1' }) })
    expect(writeMeta.description).toContain('Trung Tâm ABC')
    expect(writeMeta.description).not.toContain('Luyenthiao')
    expect(writeMeta.openGraph).toMatchObject({ title: 'Bài thi Viết | ABC' })
  })
})
