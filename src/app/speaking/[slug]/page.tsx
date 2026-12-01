import type { Metadata } from 'next'

import { SpeakingFlowRoute } from '@/components/speaking'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

interface PageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  return fetchPageSiteMetadata({
    title: 'Bài thi Nói',
    description: 'Bài thi Nói tiếng Anh trực tuyến — nghe và trả lời bằng giọng nói trên {siteName}.',
    keywords: ['luyện nói tiếng anh', 'speaking'],
    canonical: `/speaking/${slug}`,
  })
}

export default async function SpeakingTestPage({ params }: PageProps): Promise<React.ReactElement> {
  const { slug } = await params
  return <SpeakingFlowRoute slug={slug} />
}
