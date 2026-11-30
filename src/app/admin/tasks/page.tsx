import type { Metadata } from 'next'
import type { ReactElement } from 'react'

import { TasksAdminView } from '@/components/admin'

export const metadata: Metadata = {
  title: 'Quản lý Nhiệm vụ',
  description: 'Thiết lập nhiệm vụ hàng ngày, hàng tuần, thành tựu và điểm thưởng.',
  keywords: ['admin', 'tasks', 'gamification'],
  alternates: { canonical: '/admin/tasks' },
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Quản lý Nhiệm vụ',
    description: 'Quản lý nhiệm vụ.',
  },
}

export default function AdminTasksPage(): ReactElement {
  return <TasksAdminView />
}
