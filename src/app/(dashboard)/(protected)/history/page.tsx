import type { Metadata } from 'next'

import { HistoryView } from '@/components/history'
import { ROUTES } from '@/constants'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Lịch sử làm bài',
    description: 'Xem lại các bài thi đã làm, lọc theo cấp độ, kỹ năng và thời gian.',
    keywords: ['lịch sử làm bài', 'kết quả thi thử', 'luyện thi tiếng Anh'],
    canonical: ROUTES.HISTORY,
  })
}

export default function HistoryPage(): React.ReactElement {
  return <HistoryView />
}
