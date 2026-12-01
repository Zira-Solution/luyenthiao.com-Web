import type { Metadata } from 'next'
import { Suspense } from 'react'

import { ExamResultFallback } from '@/components/exam/exam-result-fallback'
import { ExamResultView } from '@/components/exam/exam-result-view'
import { ROUTES } from '@/constants'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Kết quả bài thi',
    description: 'Xem điểm số và chi tiết kết quả bài thi vừa hoàn thành.',
    keywords: ['kết quả bài thi', 'điểm thi thử', 'luyện thi tiếng Anh'],
    canonical: ROUTES.TEST_RESULT,
  })
}

export default function TestResultPage(): React.ReactElement {
  return (
    <Suspense fallback={<ExamResultFallback />}>
      <ExamResultView />
    </Suspense>
  )
}
