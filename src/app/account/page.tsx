import type { Metadata } from 'next'

import { AccountProfileForm } from '@/components/auth'
import { ROUTES } from '@/constants'
import { getPublicSchools } from '@/lib/api/public'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Hồ sơ tài khoản',
    description: 'Xem và cập nhật thông tin tài khoản {siteName}.',
    keywords: ['tài khoản', 'hồ sơ', '{siteName}'],
    canonical: ROUTES.ACCOUNT,
  })
}

export const dynamic = 'force-dynamic'

export default async function AccountPage(): Promise<React.ReactElement> {
  const schoolsRes = await getPublicSchools()
  const schools = schoolsRes.ok ? schoolsRes.data : []

  return (
    <main className="bg-page-bg flex min-h-screen items-center justify-center px-4 py-12">
      <AccountProfileForm schools={schools} />
    </main>
  )
}
