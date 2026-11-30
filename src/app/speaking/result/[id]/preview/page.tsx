import type { Metadata } from 'next'

import { SpeakingPreviewRoute } from '@/components/speaking'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  return fetchPageSiteMetadata({
    title: 'Chi tiết đáp án bài Nói',
    description: 'Chi tiết đáp án và bản ghi âm của bài thi Nói trên {siteName}.',
    keywords: ['chi tiết bài nói', 'bản ghi âm speaking'],
    canonical: `/speaking/result/${id}/preview`,
    robots: { index: false, follow: false },
  })
}

export default async function SpeakingPreviewPage({
  params,
}: PageProps): Promise<React.ReactElement> {
  const { id } = await params
  return <SpeakingPreviewRoute submissionId={id} />
}
