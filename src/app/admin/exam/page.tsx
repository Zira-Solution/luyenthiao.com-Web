import type { Metadata } from 'next'
import type { ReactElement } from 'react'

import { ExamListTable } from '@/components/admin/exam/exam-list-table'

export const metadata: Metadata = {
  title: 'Quản lý đề thi',
  description: 'Tạo, sửa, xóa và xuất/nhập các đề thi tiếng Anh.',
  keywords: ['admin', 'đề thi', 'exam'],
  alternates: { canonical: '/admin/exam' },
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Quản lý đề thi',
    description: 'Công cụ quản lý đề thi.',
  },
}

export default function AdminExamsPage(): ReactElement {
  return <ExamListTable />
}
