import type { Metadata } from 'next'
import type { ReactElement } from 'react'

import { GrammarAdminView } from '@/components/admin'

export const metadata: Metadata = {
  title: 'Quản lý Ngữ pháp',
  description: 'Quản lý kho chủ điểm ngữ pháp, công thức và ví dụ cho học viên.',
  keywords: ['admin', 'grammar'],
  alternates: { canonical: '/admin/grammar' },
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Quản lý Ngữ pháp',
    description: 'Quản lý kho ngữ pháp.',
  },
}

export default function AdminGrammarPage(): ReactElement {
  return <GrammarAdminView />
}
