import type { Metadata } from 'next'

import { DashboardView } from '@/components/dashboard'
import { ROUTES } from '@/constants'
import { getPlanets } from '@/lib/api/public'
import { fetchPublicSiteConfigSsr } from '@/lib/api/public-site-config'
import { buildRootMetadata } from '@/lib/site-metadata'
import fixturePlanets from '@/schemas/__fixtures__/planets.json'
import { toPlanets } from '@/schemas/planet'

export async function generateMetadata(): Promise<Metadata> {
  const siteConfig = await fetchPublicSiteConfigSsr()
  const base = buildRootMetadata(siteConfig)
  return {
    ...base,
    title: { absolute: siteConfig.seo.defaultTitle || siteConfig.siteInfo.siteName },
    alternates: { canonical: ROUTES.HOME },
    openGraph: {
      ...base.openGraph,
      url: ROUTES.HOME,
    },
  }
}

interface DashboardPageProps {
  searchParams?: Promise<{ planet?: string }>
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps): Promise<React.ReactElement> {
  const [result, resolvedParams] = await Promise.all([
    getPlanets(),
    searchParams ? searchParams : Promise.resolve(undefined),
  ])

  // Fallback gracefully to fixture data when backend is not running (e.g. mobile UI testing)
  const planets = result.ok ? result.data : toPlanets(fixturePlanets)

  return <DashboardView planets={planets} initialSlug={resolvedParams?.planet} />
}
