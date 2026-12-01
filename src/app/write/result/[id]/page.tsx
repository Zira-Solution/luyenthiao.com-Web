import type { Metadata } from 'next'
import { Suspense } from 'react'

import { WritingResultRoute } from '@/components/writing'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  return fetchPageSiteMetadata({
    title: 'Kết quả bài thi Viết',
    description: 'Điểm và nhận xét chi tiết cho bài thi Viết trên {siteName}.',
    keywords: ['kết quả bài viết', 'chấm bài writing'],
    canonical: `/write/result/${id}`,
    robots: { index: false, follow: false },
  })
}

export default async function WritingResultPage({
  params,
}: PageProps): Promise<React.ReactElement> {
  const { id } = await params
  return (
    <Suspense
      fallback={
        <main className="bg-page-bg flex h-[100dvh] w-full items-center justify-center">
          <div className="h-12 w-12 animate-spin rounded-full border-t-2 border-white" />
        </main>
      }
    >
      <WritingResultRoute id={id} />
    </Suspense>
  )
}
