import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { ChallengeRoomView } from '@/components/challenges'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>
}): Promise<Metadata> {
  const [{ code }, t] = await Promise.all([params, getTranslations('Meta')])
  return fetchPageSiteMetadata({
    title: `${t('challengeRoomTitle')} ${code.toUpperCase()}`,
    description: t('challengeRoomDescription', { siteName: '{siteName}' }),
    keywords: ['phòng đấu trường', 'thách đấu tiếng anh'],
    canonical: `/challenges/room/${code}`,
    robots: { index: false, follow: false },
  })
}

export default async function ChallengeRoomPage({
  params,
}: {
  params: Promise<{ code: string }>
}): Promise<React.ReactElement> {
  const { code } = await params
  return <ChallengeRoomView code={code} />
}
