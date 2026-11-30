import type { Metadata } from 'next'

import { ChallengeLobbyView } from '@/components/challenges'
import { ROUTES } from '@/constants'
import { getPlanets } from '@/lib/api/public'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'
import fixturePlanets from '@/schemas/__fixtures__/planets.json'
import { toPlanets } from '@/schemas/planet'

export const dynamic = 'force-dynamic'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Đấu trường trực tuyến',
    description: 'Thách đấu tiếng Anh thời gian thực cùng bạn bè hoặc Bot AI trên {siteName}.',
    keywords: ['đấu trường tiếng anh', 'thách đấu', 'quiz realtime'],
    canonical: ROUTES.CHALLENGES,
  })
}

export default async function ChallengesPage(): Promise<React.ReactElement> {
  const res = await getPlanets()
  const planets = res.ok ? res.data : toPlanets(fixturePlanets)
  return <ChallengeLobbyView planets={planets} />
}
