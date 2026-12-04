import type { Metadata } from 'next'
import dynamic from 'next/dynamic'

import { ROUTES } from '@/constants'
import { getPlanets } from '@/lib/api/public'
import { fetchPublicSiteConfigSsr } from '@/lib/api/public-site-config'
import { buildRootMetadata } from '@/lib/site-metadata'
import fixturePlanets from '@/schemas/__fixtures__/planets.json'
import { onlyAnimatedPlanets, toPlanets } from '@/schemas/planet'

const DashboardView = dynamic(() =>
  import('@/components/dashboard').then((mod) => mod.DashboardView),
)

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

  const shown = onlyAnimatedPlanets(planets)
  // Fall back to the middle one (also for links to a hidden planet) so a neighbour shows on both sides
  const requested = shown.find((planet) => planet.slug === resolvedParams?.planet)?.slug

  return <DashboardView planets={shown} initialSlug={requested ?? 'melody'} />
}
