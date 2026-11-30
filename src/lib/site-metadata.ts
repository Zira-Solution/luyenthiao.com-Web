import type { Metadata } from 'next'

import { APP_DESCRIPTION, APP_NAME } from '@/constants'
import { fetchPublicSiteConfigSsr } from '@/lib/api/public-site-config'
import { env } from '@/lib/env'
import { normalizeTitleTemplate, safeExternalUrl } from '@/lib/site-config'
import type { AdminSiteConfig } from '@/schemas/admin-site-config'

export interface ChildPageMetaInput {
  title: string
  description: string
  keywords?: string[]
  canonical?: string
  ogTitle?: string
  robots?: Metadata['robots']
  useAbsoluteHomeTitle?: boolean
}

function mergeKeywordLists(primary: string[] = [], base: string[] = []): string[] {
  const seen = new Set<string>()
  const merged: string[] = []
  for (const item of [...primary, ...base]) {
    const trimmed = item.trim()
    if (!trimmed || seen.has(trimmed)) continue
    seen.add(trimmed)
    merged.push(trimmed)
  }
  return merged
}

function interpolateBrandVars(text: string, config: AdminSiteConfig): string {
  const siteName = config.siteInfo.siteName.trim() || APP_NAME
  const cmsLabel = config.siteInfo.cmsLabel.trim() || siteName
  return text.replaceAll('{siteName}', siteName).replaceAll('{cmsLabel}', cmsLabel)
}

export function buildRootMetadata(config: AdminSiteConfig): Metadata {
  const siteName = config.siteInfo.siteName.trim() || APP_NAME
  const defaultTitle = config.seo.defaultTitle.trim() || siteName
  const template = normalizeTitleTemplate(config.seo.titleTemplate, siteName)
  const description = config.seo.description.trim() || APP_DESCRIPTION
  const faviconUrl =
    safeExternalUrl(config.globalAssets.favicon) ?? safeExternalUrl(config.globalAssets.logo)
  const ogImageUrl =
    safeExternalUrl(config.seo.ogImage) ?? safeExternalUrl(config.globalAssets.logo)

  return {
    metadataBase: new URL(env.APP_URL),
    title: {
      default: defaultTitle,
      template,
    },
    description,
    keywords: config.seo.keywords,
    ...(faviconUrl
      ? {
          icons: {
            icon: faviconUrl,
            apple: faviconUrl,
          },
        }
      : {}),
    openGraph: {
      type: 'website',
      siteName,
      title: defaultTitle,
      description,
      ...(ogImageUrl ? { images: [{ url: ogImageUrl }] } : {}),
    },
    appleWebApp: {
      capable: true,
      statusBarStyle: 'default',
      title: siteName,
    },
  }
}

export function buildPageMetadata(config: AdminSiteConfig, input: ChildPageMetaInput): Metadata {
  const siteName = config.siteInfo.siteName.trim() || APP_NAME
  const template = normalizeTitleTemplate(config.seo.titleTemplate, siteName)
  const description = interpolateBrandVars(input.description, config)
  const titleText = interpolateBrandVars(input.title, config)
  const rawOgTitle = input.ogTitle ? interpolateBrandVars(input.ogTitle, config) : titleText
  const brandedOgTitle = input.useAbsoluteHomeTitle
    ? config.seo.defaultTitle.trim() || rawOgTitle
    : template.replace('%s', rawOgTitle)
  const keywords = mergeKeywordLists(
    (input.keywords ?? []).map((kw) => interpolateBrandVars(kw, config)),
    config.seo.keywords,
  )

  return {
    title: input.useAbsoluteHomeTitle
      ? { absolute: config.seo.defaultTitle.trim() || titleText }
      : titleText,
    description,
    keywords,
    ...(input.canonical ? { alternates: { canonical: input.canonical } } : {}),
    ...(input.robots ? { robots: input.robots } : {}),
    openGraph: {
      title: brandedOgTitle,
      description,
      type: 'website',
    },
  }
}

export async function fetchPageSiteMetadata(input: ChildPageMetaInput): Promise<Metadata> {
  const config = await fetchPublicSiteConfigSsr()
  return buildPageMetadata(config, input)
}
