import { z } from '@/lib/zod'
import { optStr } from '@/schemas/admin-common'

export const DEFAULT_SITE_INFO = {
  siteName: 'luyenthiao.com',
  brandBadge: 'LUYỆN THI ẢO',
  tagline: 'Vương Quốc Luyện Thi Tiếng Anh Diệu Kỳ',
  aiBrandName: 'Luyện Thi Ảo AI',
  cmsLabel: 'Luyenthiao CMS',
  copyright: '© 2026 luyenthiao.com. All rights reserved.',
} as const

export const DEFAULT_SITE_SEO = {
  defaultTitle: 'luyenthiao.com',
  titleTemplate: '%s | luyenthiao.com',
  description:
    'Luyện thi tiếng Anh trực tuyến: làm bài thi thử, luyện Nghe, Nói, Đọc, Viết và theo dõi tiến bộ.',
  keywords: [
    'luyện thi tiếng Anh',
    'thi thử tiếng Anh',
    'Starters',
    'Movers',
    'Flyers',
    'TOEFL Primary',
  ],
  ogImage: '',
}

export const DEFAULT_SITE_CONTACT = {
  hotline: '19001234',
  zaloUrl: 'https://zalo.me',
  email: '',
  facebookUrl: '',
  address: '',
  supportHours: '',
} as const

export const siteInfoSchema = z.object({
  siteName: z.string().default(DEFAULT_SITE_INFO.siteName),
  brandBadge: z.string().default(DEFAULT_SITE_INFO.brandBadge),
  tagline: z.string().default(DEFAULT_SITE_INFO.tagline),
  aiBrandName: z.string().default(DEFAULT_SITE_INFO.aiBrandName),
  cmsLabel: z.string().default(DEFAULT_SITE_INFO.cmsLabel),
  copyright: z.string().default(DEFAULT_SITE_INFO.copyright),
})

export const siteSeoSchema = z.object({
  defaultTitle: z.string().default(DEFAULT_SITE_SEO.defaultTitle),
  titleTemplate: z.string().default(DEFAULT_SITE_SEO.titleTemplate),
  description: z.string().default(DEFAULT_SITE_SEO.description),
  keywords: z.array(z.string()).default([...DEFAULT_SITE_SEO.keywords]),
  ogImage: z.string().default(DEFAULT_SITE_SEO.ogImage),
})

export const siteContactSchema = z.object({
  hotline: z.string().default(DEFAULT_SITE_CONTACT.hotline),
  zaloUrl: z.string().default(DEFAULT_SITE_CONTACT.zaloUrl),
  email: z.string().default(DEFAULT_SITE_CONTACT.email),
  facebookUrl: z.string().default(DEFAULT_SITE_CONTACT.facebookUrl),
  address: z.string().default(DEFAULT_SITE_CONTACT.address),
  supportHours: z.string().default(DEFAULT_SITE_CONTACT.supportHours),
})

export const siteLanguageSchema = z.object({
  code: z.enum(['vi', 'en']),
  label: z.string(),
  flagSvgId: z.enum(['vn', 'us']),
  flagImage: optStr(),
})

export const siteMapTextEntrySchema = z.object({
  vi: z.string(),
  en: z.string(),
})

export const siteConfigSchema = z.object({
  siteInfo: siteInfoSchema.default({ ...DEFAULT_SITE_INFO }),
  seo: siteSeoSchema.default({ ...DEFAULT_SITE_SEO, keywords: [...DEFAULT_SITE_SEO.keywords] }),
  contact: siteContactSchema.default({ ...DEFAULT_SITE_CONTACT }),
  mapAssets: z.record(z.string(), z.string()).default({}),
  mapTexts: z.record(z.string(), siteMapTextEntrySchema).default({}),
  languages: z.array(siteLanguageSchema).default([]),
  defaultLanguage: z.enum(['vi', 'en']).default('vi'),
  globalAssets: z.record(z.string(), z.string()).default({}),
  authAssets: z.record(z.string(), z.string()).default({}),
  homeAssets: z
    .object({
      background: z.string().default(''),
      topbarIcons: z.record(z.string(), z.string()).default({}),
      bottomNavIcons: z.record(z.string(), z.string()).default({}),
    })
    .default({ background: '', topbarIcons: {}, bottomNavIcons: {} }),
  speakingAssets: z.record(z.string(), z.string()).default({}),
  writingAssets: z.record(z.string(), z.string()).default({}),
  challengeAssets: z.record(z.string(), z.string()).default({}),
  checkpointAssets: z.record(z.string(), z.string()).default({}),
})

export type AdminSiteConfig = z.output<typeof siteConfigSchema>
