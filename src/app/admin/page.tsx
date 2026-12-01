import type { Metadata } from 'next'
import type { ReactElement } from 'react'

import { AdminOverview } from '@/components/admin'

export const metadata: Metadata = {
  title: 'Tổng quan quản trị',
  description: 'Trung tâm quản lý nội dung và đề thi.',
  keywords: ['admin', 'cms', 'quản trị'],
  alternates: { canonical: '/admin' },
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Tổng quan quản trị',
    description: 'Trung tâm quản lý nội dung và đề thi.',
  },
}

export default function AdminOverviewPage(): ReactElement {
  return <AdminOverview />
}
