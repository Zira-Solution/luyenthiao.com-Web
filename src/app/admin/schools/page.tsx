import type { Metadata } from 'next'
import type { ReactElement } from 'react'

import { SchoolsAdminView } from '@/components/admin'

export const metadata: Metadata = {
  title: 'Quản lý Trường học',
  description: 'Quản lý danh sách trường học liên kết và thống kê học viên.',
  keywords: ['admin', 'schools'],
  alternates: { canonical: '/admin/schools' },
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Quản lý Trường học',
    description: 'Quản lý trường học.',
  },
}

export default function AdminSchoolsPage(): ReactElement {
  return <SchoolsAdminView />
}
