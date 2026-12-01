import type { Metadata } from 'next'

import { SpeakingResultRoute } from '@/components/speaking'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  return fetchPageSiteMetadata({
    title: 'Kết quả bài Nói',
    description: 'Kết quả và nhận xét bài thi Nói trên {siteName}.',
    keywords: ['kết quả bài nói', 'chấm bài speaking'],
    canonical: `/speaking/result/${id}`,
    robots: { index: false, follow: false },
  })
}

export default async function SpeakingResultPage({
  params,
}: PageProps): Promise<React.ReactElement> {
  const { id } = await params
  return <SpeakingResultRoute submissionId={id} />
}
