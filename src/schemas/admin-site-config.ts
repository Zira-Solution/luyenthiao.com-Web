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

export const DEFAULT_SITE_FEATURES = {
  challenges: true,
  speaking: true,
  writing: true,
  placement: true,
  vocab: true,
  grammar: true,
  allowRegister: true,
} as const

export const DEFAULT_SITE_MAINTENANCE = {
  enabled: false,
  message: 'Hệ thống đang bảo trì nâng cấp, vui lòng quay lại sau ít phút!',
} as const

export const DEFAULT_SITE_ANNOUNCEMENT = {
  enabled: false,
  text: '',
  linkText: '',
  linkUrl: '',
  bgColor: '#f59e0b',
} as const

export const DEFAULT_SITE_THEME = {
  primaryColor: '#6534b5',
  accentColor: '#f59e0b',
} as const

export const DEFAULT_SITE_AI_CONFIG = {
  enabled: true,
  autoGradeOnSubmit: true,
  writingPrompt: '',
  speakingPrompt: '',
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

export const siteTextOverrideEntrySchema = z.object({
  vi: z.string().optional(),
  en: z.string().optional(),
})

export const siteFeaturesSchema = z.object({
  challenges: z.boolean().default(DEFAULT_SITE_FEATURES.challenges),
  speaking: z.boolean().default(DEFAULT_SITE_FEATURES.speaking),
  writing: z.boolean().default(DEFAULT_SITE_FEATURES.writing),
  placement: z.boolean().default(DEFAULT_SITE_FEATURES.placement),
  vocab: z.boolean().default(DEFAULT_SITE_FEATURES.vocab),
  grammar: z.boolean().default(DEFAULT_SITE_FEATURES.grammar),
  allowRegister: z.boolean().default(DEFAULT_SITE_FEATURES.allowRegister),
})

export const siteMaintenanceSchema = z.object({
  enabled: z.boolean().default(DEFAULT_SITE_MAINTENANCE.enabled),
  message: z.string().default(DEFAULT_SITE_MAINTENANCE.message),
})

export const siteAnnouncementSchema = z.object({
  enabled: z.boolean().default(DEFAULT_SITE_ANNOUNCEMENT.enabled),
  text: z.string().default(DEFAULT_SITE_ANNOUNCEMENT.text),
  linkText: z.string().default(DEFAULT_SITE_ANNOUNCEMENT.linkText),
  linkUrl: z.string().default(DEFAULT_SITE_ANNOUNCEMENT.linkUrl),
  bgColor: z.string().default(DEFAULT_SITE_ANNOUNCEMENT.bgColor),
})

export const siteThemeSchema = z.object({
  primaryColor: z.string().default(DEFAULT_SITE_THEME.primaryColor),
  accentColor: z.string().default(DEFAULT_SITE_THEME.accentColor),
})

export const siteAiConfigSchema = z.object({
  enabled: z.boolean().default(DEFAULT_SITE_AI_CONFIG.enabled),
  autoGradeOnSubmit: z.boolean().default(DEFAULT_SITE_AI_CONFIG.autoGradeOnSubmit),
  writingPrompt: z.string().default(DEFAULT_SITE_AI_CONFIG.writingPrompt),
  speakingPrompt: z.string().default(DEFAULT_SITE_AI_CONFIG.speakingPrompt),
})

export const siteConfigSchema = z.object({
  siteInfo: siteInfoSchema.default({ ...DEFAULT_SITE_INFO }),
  seo: siteSeoSchema.default({ ...DEFAULT_SITE_SEO, keywords: [...DEFAULT_SITE_SEO.keywords] }),
  contact: siteContactSchema.default({ ...DEFAULT_SITE_CONTACT }),
  mapAssets: z.record(z.string(), z.string()).default({}),
  mapTexts: z.record(z.string(), siteMapTextEntrySchema).default({}),
  languages: z.array(siteLanguageSchema).default([]),
  defaultLanguage: z.enum(['vi', 'en']).default('vi'),
  features: siteFeaturesSchema.default({ ...DEFAULT_SITE_FEATURES }),
  maintenance: siteMaintenanceSchema.default({ ...DEFAULT_SITE_MAINTENANCE }),
  announcement: siteAnnouncementSchema.default({ ...DEFAULT_SITE_ANNOUNCEMENT }),
  theme: siteThemeSchema.default({ ...DEFAULT_SITE_THEME }),
  aiConfig: siteAiConfigSchema.default({ ...DEFAULT_SITE_AI_CONFIG }),
  textOverrides: z.record(z.string(), siteTextOverrideEntrySchema).default({}),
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
