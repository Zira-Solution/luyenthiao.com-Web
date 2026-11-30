import 'server-only'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { env } from '@/lib/env'
import { mergeSiteConfig } from '@/lib/site-config'
import { siteConfigSchema, type AdminSiteConfig } from '@/schemas/admin-site-config'

const SITE_CONFIG_REVALIDATE_SECONDS = 60
const SITE_CONFIG_TIMEOUT_MS = 4000

/**
 * Fetches public CMS branding, SEO, and contact settings for RootLayout SSR metadata and initial
 * hydration. Never throws so `next build` and cold containers stay healthy if BE is offline.
 */
export async function fetchPublicSiteConfigSsr(): Promise<AdminSiteConfig> {
  try {
    const response = await fetch(`${env.API_URL}/site-config/public`, {
      headers: { Accept: 'application/json' },
      next: { revalidate: SITE_CONFIG_REVALIDATE_SECONDS, tags: ['site-config'] },
      signal: AbortSignal.timeout(SITE_CONFIG_TIMEOUT_MS),
    })
    if (!response.ok) {
      return DEFAULT_SITE_CONFIG_CLIENT
    }
    const parsed = siteConfigSchema.safeParse(await response.json())
    if (!parsed.success) {
      return DEFAULT_SITE_CONFIG_CLIENT
    }
    return mergeSiteConfig(parsed.data)
  } catch {
    return DEFAULT_SITE_CONFIG_CLIENT
  }
}
