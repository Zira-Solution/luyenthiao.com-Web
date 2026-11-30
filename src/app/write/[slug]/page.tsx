import type { Metadata } from 'next'

import { WritingFlowRoute } from '@/components/writing'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

interface PageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  return fetchPageSiteMetadata({
    title: 'Bài thi Viết',
    description: 'Bài thi viết tiếng Anh trực tuyến trên {siteName}.',
    keywords: ['luyện viết tiếng anh', 'writing'],
    canonical: `/write/${slug}`,
  })
}

export default async function WritingTestPage({ params }: PageProps): Promise<React.ReactElement> {
  const { slug } = await params
  return <WritingFlowRoute slug={slug} />
}
