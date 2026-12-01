import type { Metadata } from 'next'

import { TasksView } from '@/components/tasks'
import { ROUTES } from '@/constants'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Nhiệm vụ hằng ngày',
    description: 'Hoàn thành nhiệm vụ mỗi ngày để nhận kim cương và xu.',
    keywords: ['nhiệm vụ hằng ngày', 'phần thưởng', 'luyện thi tiếng Anh'],
    canonical: ROUTES.TASKS,
  })
}

export default function TasksPage(): React.ReactElement {
  return <TasksView />
}
