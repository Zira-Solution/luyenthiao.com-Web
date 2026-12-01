import type { Metadata } from 'next'
import type { ReactElement } from 'react'

import { AttemptsAdminView } from '@/components/admin'

export const metadata: Metadata = {
  title: 'Lịch sử làm bài',
  description: 'Tra cứu lượt làm bài thi thử và điểm số của học viên trên toàn hệ thống.',
  keywords: ['admin', 'exam attempts', 'monitoring'],
  alternates: { canonical: '/admin/attempts' },
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Lịch sử làm bài',
    description: 'Giám sát bài làm học viên.',
  },
}

export default function AdminAttemptsPage(): ReactElement {
  return <AttemptsAdminView />
}
