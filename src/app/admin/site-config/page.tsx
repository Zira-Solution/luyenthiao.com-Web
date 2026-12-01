import type { Metadata } from 'next'
import type { ReactElement } from 'react'

import { SiteConfigView } from '@/components/admin'

export const metadata: Metadata = {
  title: 'Cấu hình hệ thống & Giao diện',
  description:
    'Quản lý thương hiệu, SEO, liên hệ, logo, favicon và tài nguyên giao diện qua site-config.',
  keywords: ['admin', 'site-config', 'seo', 'branding'],
  alternates: { canonical: '/admin/site-config' },
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Cấu hình hệ thống & Giao diện',
    description: 'Quản lý cấu hình thương hiệu, SEO và tài nguyên giao diện.',
  },
}

export default function AdminSiteConfigPage(): ReactElement {
  return <SiteConfigView />
}
