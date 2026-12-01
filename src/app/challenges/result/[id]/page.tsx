import type { Metadata } from 'next'

import { ChallengeResultView } from '@/components/challenges'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  return fetchPageSiteMetadata({
    title: 'Kết quả trận thách đấu',
    description: 'Bảng xếp hạng và tổng kết điểm trận thách đấu tiếng Anh trên {siteName}.',
    keywords: ['kết quả đấu trường', 'bảng xếp hạng'],
    canonical: `/challenges/result/${id}`,
    robots: { index: false, follow: false },
  })
}

export default async function ChallengeResultPage({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<React.ReactElement> {
  const { id } = await params
  return <ChallengeResultView id={id} />
}
