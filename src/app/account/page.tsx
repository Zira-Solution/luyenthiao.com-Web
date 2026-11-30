import type { Metadata } from 'next'

import { AccountProfileForm } from '@/components/auth'
import { APP_NAME, ROUTES } from '@/constants'
import { getPublicSchools } from '@/lib/api/public'

export const metadata: Metadata = {
  title: 'Hồ sơ tài khoản',
  description: `Xem và cập nhật thông tin tài khoản ${APP_NAME}.`,
  keywords: ['tài khoản', 'hồ sơ', APP_NAME],
  alternates: { canonical: ROUTES.ACCOUNT },
  openGraph: {
    title: 'Hồ sơ tài khoản',
    description: `Xem và cập nhật thông tin tài khoản ${APP_NAME}.`,
  },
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
