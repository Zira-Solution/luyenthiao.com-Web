import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { ChallengeLobbyView } from '@/components/challenges'
import { ROUTES } from '@/constants'
import { getPlanets } from '@/lib/api/public'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'
import fixturePlanets from '@/schemas/__fixtures__/planets.json'
import { toPlanets } from '@/schemas/planet'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Meta')
  return fetchPageSiteMetadata({
    title: t('challengesTitle'),
    description: t('challengesDescription', { siteName: '{siteName}' }),
    keywords: ['đấu trường tiếng anh', 'thách đấu', 'quiz realtime'],
    canonical: ROUTES.CHALLENGES,
  })
}

export default async function ChallengesPage(): Promise<React.ReactElement> {
  const res = await getPlanets()
  const planets = res.ok ? res.data : toPlanets(fixturePlanets)
  return <ChallengeLobbyView planets={planets} />
}
