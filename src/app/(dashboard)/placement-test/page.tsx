import type { Metadata } from 'next'

import { PlacementTestView } from '@/components/placement-test'
import { ROUTES } from '@/constants'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Kiểm tra đầu vào',
    description: 'Làm bài kiểm tra ngắn để biết trình độ tiếng Anh hiện tại của bạn.',
    keywords: ['kiểm tra đầu vào', 'test trình độ tiếng Anh', 'thi thử'],
    canonical: ROUTES.PLACEMENT_TEST,
  })
}

export default function PlacementTestPage(): React.ReactElement {
  return <PlacementTestView />
}
