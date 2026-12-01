import type { Metadata } from 'next'

import { ChallengeRoomView } from '@/components/challenges'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>
}): Promise<Metadata> {
  const { code } = await params
  return fetchPageSiteMetadata({
    title: 'Phòng thi đấu trực tuyến',
    description: 'Phòng thi đấu tiếng Anh thời gian thực trên {siteName}.',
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
