import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { ChallengeLobbyView } from '@/components/challenges'
import { getPlanets } from '@/lib/api/public'
import { levelLabel } from '@/lib/level-label'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'
import fixturePlanets from '@/schemas/__fixtures__/planets.json'
import { toPlanets } from '@/schemas/planet'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const [{ slug }, t] = await Promise.all([params, getTranslations('Meta')])
  const levelName = levelLabel(slug)
  return fetchPageSiteMetadata({
    title: `${t('challengesTitle')} - ${levelName}`,
    description: t('challengesDescription', { siteName: '{siteName}' }),
    keywords: ['đấu trường', slug, levelName, 'thách đấu tiếng anh'],
    canonical: `/challenges/${slug}`,
  })
}

export default async function ChallengeLevelPage({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<React.ReactElement> {
  const [{ slug }, res] = await Promise.all([params, getPlanets()])
  const planets = res.ok ? res.data : toPlanets(fixturePlanets)
  return <ChallengeLobbyView planets={planets} initialSlug={slug} />
}
