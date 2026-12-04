import type { Metadata } from 'next'
import dynamic from 'next/dynamic'
import type { ReactElement } from 'react'

const ExamEditor = dynamic(() =>
  import('@/components/admin/exam/editor/exam-editor').then((mod) => mod.ExamEditor),
)

interface PageProps {
  params: Promise<{ id: string }>
}

export const metadata: Metadata = {
  title: 'Sửa đề thi',
  description: 'Chỉnh sửa nội dung đề thi tiếng Anh.',
  keywords: ['admin', 'sửa đề thi', 'exam'],
  alternates: { canonical: '/admin/exam' },
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Sửa đề thi',
    description: 'Chỉnh sửa nội dung đề thi tiếng Anh.',
  },
}

export default async function AdminExamEditorPage({ params }: PageProps): Promise<ReactElement> {
  const { id } = await params
  return <ExamEditor examId={id} />
}
