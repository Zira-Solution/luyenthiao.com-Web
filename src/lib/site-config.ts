import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { parseOrThrow } from '@/lib/api/parse'
import { apiFetch } from '@/lib/api-client'
import { siteConfigSchema, type AdminSiteConfig } from '@/schemas/admin-site-config'

export type SiteLanguage = 'vi' | 'en'

const LEGACY_ASSET_UPGRADES: Record<string, string> = {
  '/clone-assets/bingo-vn.png': '/assets/learning-garden/island/garden_island_diorama.webp',
  '/clone-assets/media/icon-diamonds.580d8a36.png':
    '/clone-assets/speaking/icon-diamonds.580d8a36.webp',
  '/clone-assets/media/bg-home.72e8fdd5.jpg': '/clone-assets/media/bg-home.72e8fdd5.webp',
  '/clone-assets/bg.1e17df80.png': '/clone-assets/bg.1e17df80.webp',
  '/clone-assets/logo.46df16c4.png': '/clone-assets/logo.46df16c4.webp',
  '/clone-assets/writing/default-frame.png': '/clone-assets/writing/default-frame.webp',
  '/clone-assets/ic-logout.7baec1b3.png': '/clone-assets/ic-logout.7baec1b3.webp',
  '/clone-assets/rocket_flyer.png': '/clone-assets/rocket_flyer.webp',
  '/clone-assets/media/icon_trophy.32089636.png': '/clone-assets/media/icon_trophy.32089636.webp',
  '/clone-assets/bg-input-header.png': '/clone-assets/bg-input-header.webp',
  '/clone-assets/bg-input-body.png': '/clone-assets/bg-input-body.webp',
  '/clone-assets/bg-input-footer.png': '/clone-assets/bg-input-footer.webp',
  '/clone-assets/media/ic-challenge.9b2229cb.png': '/clone-assets/media/ic-challenge.9b2229cb.webp',
  '/clone-assets/media/level-filter.337790ac.png': '/clone-assets/media/level-filter.337790ac.webp',
  '/clone-assets/media/map.30295c2a.png': '/clone-assets/media/map.30295c2a.webp',
  '/clone-assets/media/icon_target.87047c90.png': '/clone-assets/media/icon_target.87047c90.webp',
  '/clone-assets/media/ic_free.7a24c735.png': '/clone-assets/media/ic_free.7a24c735.webp',
  '/clone-assets/media/icon_bag.b6e8d7e3.png': '/clone-assets/media/icon_bag.b6e8d7e3.webp',
  '/clone-assets/media/icon-call.c4ff351b.png': '/clone-assets/media/icon-call.c4ff351b.webp',
  '/clone-assets/media/icon-chat.fa14d2f7.png': '/clone-assets/media/icon-chat.fa14d2f7.webp',
  '/clone-assets/exam/bg-checkpoint.95231678.png': '/clone-assets/exam/bg-checkpoint.95231678.webp',
  '/clone-assets/exam/bg-checkpoint-title.f554fd72.png':
    '/clone-assets/exam/bg-checkpoint-title.f554fd72.webp',
  '/clone-assets/exam/bg-checkpoint-disabled.49d83d62.png':
    '/clone-assets/exam/bg-checkpoint-disabled.49d83d62.webp',
  '/clone-assets/exam/bg-checkpoint-title-disabled.c4613481.png':
    '/clone-assets/exam/bg-checkpoint-title-disabled.c4613481.webp',
  '/clone-assets/exam/bg-locked.451398ce.png': '/clone-assets/exam/bg-locked.451398ce.webp',
  '/clone-assets/exam/bg-back.13414e49.png': '/clone-assets/exam/bg-back.13414e49.webp',
  '/clone-assets/exam/bg-back-m.1d28391b.png': '/clone-assets/exam/bg-back-m.1d28391b.webp',
  '/clone-assets/exam/bg-title.de447cb5.png': '/clone-assets/exam/bg-title.de447cb5.webp',
  '/clone-assets/exam/bg-speaking-video-btn.80759ee2.png':
    '/clone-assets/exam/bg-speaking-video-btn.80759ee2.webp',
  '/clone-assets/exam/bg-random.66cd8920.png': '/clone-assets/exam/bg-random.66cd8920.webp',
  '/clone-assets/exam/bg-random-m.dc004e87.png': '/clone-assets/exam/bg-random-m.dc004e87.webp',
  '/clone-assets/exam/border.c71a6ea1.png': '/clone-assets/exam/border.c71a6ea1.webp',
  '/clone-assets/exam/close.6f7d2509.png': '/clone-assets/exam/close.6f7d2509.webp',
  '/clone-assets/exam/icon-bottom-left.86e6ba91.png':
    '/clone-assets/exam/icon-bottom-left.86e6ba91.webp',
  '/clone-assets/exam/icon-bottom-right.4c460589.png':
    '/clone-assets/exam/icon-bottom-right.4c460589.webp',
  '/clone-assets/exam/rocket.67fd0fe5.png': '/clone-assets/exam/rocket.67fd0fe5.webp',
  '/clone-assets/speaking/bg.894c95ef.png': '/clone-assets/speaking/bg.894c95ef.webp',
  '/clone-assets/speaking/btn-out.94d0dd6c.png': '/clone-assets/speaking/btn-out.94d0dd6c.webp',
  '/clone-assets/speaking/box-time.2ac9e25e.png': '/clone-assets/speaking/box-time.2ac9e25e.webp',
  '/clone-assets/speaking/sound.e34e2ea7.png': '/clone-assets/speaking/sound.e34e2ea7.webp',
  '/clone-assets/speaking/mix.a2c7f937.png': '/clone-assets/speaking/mix.a2c7f937.webp',
  '/clone-assets/speaking/book.4e98e9a5.png': '/clone-assets/speaking/book.4e98e9a5.webp',
  '/clone-assets/speaking/un-check.1f84877f.png': '/clone-assets/speaking/un-check.1f84877f.webp',
  '/clone-assets/speaking/teacher-avatar.68a16d1c.png':
    '/clone-assets/speaking/teacher-avatar.68a16d1c.webp',
  '/clone-assets/speaking/ic-speaker.1fe89d31.png':
    '/clone-assets/speaking/ic-speaker.1fe89d31.webp',
  '/clone-assets/speaking/ic-micro.298eb73f.png': '/clone-assets/speaking/ic-micro.298eb73f.webp',
  '/clone-assets/speaking/fr-exam-header.ec6a528f.png':
    '/clone-assets/speaking/fr-exam-header.ec6a528f.webp',
  '/clone-assets/speaking/btn-next.776b1baf.png': '/clone-assets/speaking/btn-next.776b1baf.webp',
  '/clone-assets/writing/radio.png': '/clone-assets/writing/radio.webp',
  '/clone-assets/writing/radio-checked.png': '/clone-assets/writing/radio-checked.webp',
  '/clone-assets/writing/arrow-left.png': '/clone-assets/writing/arrow-left.webp',
  '/clone-assets/writing/congratulation-vi.png': '/clone-assets/writing/congratulation-vi.webp',
}

function upgradeLegacyAssetMap(
  record: Record<string, string | undefined> | undefined,
): Record<string, string> | undefined {
  if (!record) return undefined
  const out: Record<string, string> = {}
  for (const [key, val] of Object.entries(record)) {
    if (typeof val === 'string') {
      out[key] = LEGACY_ASSET_UPGRADES[val] ?? val
    }
  }
  return out
}

function upgradeLegacyUrl(url: string | undefined): string | undefined {
  return typeof url === 'string' ? (LEGACY_ASSET_UPGRADES[url] ?? url) : url
}

/** Merge partial config from API safely over complete client defaults so missing nested keys never leave undefined fields. */
export function mergeSiteConfig(raw: Partial<AdminSiteConfig> | undefined): AdminSiteConfig {
  if (!raw) return DEFAULT_SITE_CONFIG_CLIENT
  return {
    ...DEFAULT_SITE_CONFIG_CLIENT,
    ...raw,
    siteInfo: { ...DEFAULT_SITE_CONFIG_CLIENT.siteInfo, ...raw.siteInfo },
    seo: {
      ...DEFAULT_SITE_CONFIG_CLIENT.seo,
      ...raw.seo,
      keywords:
        raw.seo?.keywords !== undefined
          ? raw.seo.keywords
          : [...DEFAULT_SITE_CONFIG_CLIENT.seo.keywords],
    },
    contact: { ...DEFAULT_SITE_CONFIG_CLIENT.contact, ...raw.contact },
    mapAssets: {
      ...DEFAULT_SITE_CONFIG_CLIENT.mapAssets,
      ...upgradeLegacyAssetMap(raw.mapAssets),
    },
    mapTexts: { ...DEFAULT_SITE_CONFIG_CLIENT.mapTexts, ...raw.mapTexts },
    languages:
      raw.languages && raw.languages.length > 0
        ? raw.languages
        : DEFAULT_SITE_CONFIG_CLIENT.languages,
    features: { ...DEFAULT_SITE_CONFIG_CLIENT.features, ...raw.features },
    maintenance: { ...DEFAULT_SITE_CONFIG_CLIENT.maintenance, ...raw.maintenance },
    announcement: { ...DEFAULT_SITE_CONFIG_CLIENT.announcement, ...raw.announcement },
    theme: { ...DEFAULT_SITE_CONFIG_CLIENT.theme, ...raw.theme },
    aiConfig: { ...DEFAULT_SITE_CONFIG_CLIENT.aiConfig, ...raw.aiConfig },
    textOverrides: raw.textOverrides ? { ...raw.textOverrides } : {},
    globalAssets: {
      ...DEFAULT_SITE_CONFIG_CLIENT.globalAssets,
      ...upgradeLegacyAssetMap(raw.globalAssets),
    },
    authAssets: {
      ...DEFAULT_SITE_CONFIG_CLIENT.authAssets,
      ...upgradeLegacyAssetMap(raw.authAssets),
    },
    homeAssets: {
      background:
        upgradeLegacyUrl(raw.homeAssets?.background) ||
        DEFAULT_SITE_CONFIG_CLIENT.homeAssets.background,
      topbarIcons: {
        ...DEFAULT_SITE_CONFIG_CLIENT.homeAssets.topbarIcons,
        ...upgradeLegacyAssetMap(raw.homeAssets?.topbarIcons),
      },
      bottomNavIcons: {
        ...DEFAULT_SITE_CONFIG_CLIENT.homeAssets.bottomNavIcons,
        ...upgradeLegacyAssetMap(raw.homeAssets?.bottomNavIcons),
      },
    },
    speakingAssets: {
      ...DEFAULT_SITE_CONFIG_CLIENT.speakingAssets,
      ...upgradeLegacyAssetMap(raw.speakingAssets),
    },
    writingAssets: {
      ...DEFAULT_SITE_CONFIG_CLIENT.writingAssets,
      ...upgradeLegacyAssetMap(raw.writingAssets),
    },
    challengeAssets: {
      ...DEFAULT_SITE_CONFIG_CLIENT.challengeAssets,
      ...upgradeLegacyAssetMap(raw.challengeAssets),
    },
    checkpointAssets: {
      ...DEFAULT_SITE_CONFIG_CLIENT.checkpointAssets,
      ...upgradeLegacyAssetMap(raw.checkpointAssets),
    },
  }
}

export async function fetchPublicSiteConfigClient(): Promise<AdminSiteConfig> {
  const raw = await apiFetch<unknown>('/site-config/public')
  const parsed = parseOrThrow(siteConfigSchema, raw, '/site-config/public')
  return mergeSiteConfig(parsed)
}

/**
 * Resolve an asset URL from SiteConfig:
 * - Uses `configured` whenever it is non-empty AND (if `preferredAsset` differs from `defaultPlaceholder`) was customized away from the legacy placeholder.
 * - Falls back safely to `preferredAsset ?? defaultPlaceholder` otherwise.
 */
export function resolveSiteAsset(
  configured: string | undefined,
  defaultPlaceholder: string,
  preferredAsset?: string,
): string {
  const value = configured?.trim()
  if (preferredAsset && (!value || value === defaultPlaceholder)) {
    return preferredAsset
  }
  return value || preferredAsset || defaultPlaceholder
}

/**
 * Resolves an optional Admin SiteConfig URL only when explicitly customized away from its legacy
 * placeholder, returning `null` otherwise so CSS gradients remain the default look.
 */
export function resolveOptionalSiteAsset(
  configured: string | undefined,
  defaultPlaceholder: string,
): string | null {
  const value = configured?.trim()
  if (!value || value === defaultPlaceholder) return null
  return value
}

export function resolveMapText(
  config: AdminSiteConfig,
  key: string,
  lang: SiteLanguage,
  vars?: Record<string, string | number>,
): string {
  const entry = config.mapTexts[key] ?? DEFAULT_SITE_CONFIG_CLIENT.mapTexts[key]
  let text = entry ? entry[lang] || entry.vi || entry.en : key
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, String(v))
    }
  }
  return text
}

/** Accept only local relative paths (`/foo`, rejecting `//evil.com`) or valid http(s) URLs. */
export function safeExternalUrl(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? ''
  if (!trimmed || trimmed.includes('\\')) return null
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? trimmed : null
  } catch {
    return null
  }
}

/** Build a sanitized `tel:` link from arbitrary display phone text, returning null if no digits exist. */
export function toTelHref(phone: string | undefined): string | null {
  const cleaned = (phone ?? '').trim().replace(/[^0-9+]/g, '')
  const digitsOnly = cleaned.replace(/\+/g, '')
  if (!digitsOnly) return null
  return `tel:${cleaned}`
}

/** Guarantee `%s` placeholder so Next.js `title.template` applies even if admin omits `%s`. */
export function normalizeTitleTemplate(template: string | undefined, siteName: string): string {
  const trimmed = template?.trim() ?? ''
  const fallbackName = siteName.trim() || DEFAULT_SITE_CONFIG_CLIENT.siteInfo.siteName
  if (!trimmed) return `%s | ${fallbackName}`
  return trimmed.includes('%s') ? trimmed : `%s | ${trimmed}`
}

/** Safe hex color sanitizer falling back when admin color input is invalid. */
export function sanitizeHexColor(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim() ?? ''
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback
}

const FORBIDDEN_PATH_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype'])

function clonePlainTree(node: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(node)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = clonePlainTree(v as Record<string, unknown>)
    } else {
      out[k] = v
    }
  }
  return out
}

/**
 * Deep-merge dynamic Admin `textOverrides` (`dot.path -> { vi, en }`) onto compiled `next-intl`
 * messages without mutating the static bundle.
 */
export function applySiteTextOverrides<T extends Record<string, unknown>>(
  baseMessages: T,
  overrides: Record<string, { vi?: string; en?: string }> | undefined,
  lang: SiteLanguage,
): T {
  if (!overrides) return baseMessages
  const entries = Object.entries(overrides).filter(([, pair]) => {
    const val = pair?.[lang]?.trim()
    return Boolean(val)
  })
  if (entries.length === 0) return baseMessages

  const cloned = clonePlainTree(baseMessages)
  for (const [dotPath, pair] of entries) {
    const replacement = pair[lang]?.trim()
    if (!replacement) continue
    const segments = dotPath.split('.').map((s) => s.trim()).filter(Boolean)
    if (segments.length === 0 || segments.some((s) => FORBIDDEN_PATH_SEGMENTS.has(s))) continue

    let cursor: Record<string, unknown> = cloned
    let blocked = false
    for (let i = 0; i < segments.length - 1; i++) {
      const seg = segments[i]!
      const existing = cursor[seg]
      if (existing === undefined) {
        const branch: Record<string, unknown> = {}
        cursor[seg] = branch
        cursor = branch
      } else if (existing && typeof existing === 'object' && !Array.isArray(existing)) {
        cursor = existing as Record<string, unknown>
      } else {
        blocked = true
        break
      }
    }
    if (blocked) continue
    const leaf = segments[segments.length - 1]!
    cursor[leaf] = replacement
  }
  return cloned as T
}

/** Parse comma-separated keyword text into unique trimmed tags capped at 30 items. */
export function parseKeywordsInput(raw: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const part of raw.split(',')) {
    const cleaned = part.trim().slice(0, 60)
    if (!cleaned || seen.has(cleaned)) continue
    seen.add(cleaned)
    out.push(cleaned)
    if (out.length >= 30) break
  }
  return out
}
