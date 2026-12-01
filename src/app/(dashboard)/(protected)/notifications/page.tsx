import type { Metadata } from 'next'

import { NotificationsView } from '@/components/notifications'
import { ROUTES } from '@/constants'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Thông báo',
    description: 'Theo dõi kết quả bài thi, lời mời thách đấu và phần thưởng mới.',
    keywords: ['thông báo', 'luyện thi tiếng Anh'],
    canonical: ROUTES.NOTIFICATIONS,
  })
}

export default function NotificationsPage(): React.ReactElement {
  return <NotificationsView />
}
