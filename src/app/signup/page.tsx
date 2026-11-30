import type { Metadata } from 'next'
import { Suspense } from 'react'

import { AuthPageShell } from '@/components/auth/auth-page-shell'
import { SignupForm } from '@/components/auth/signup-form'
import { ROUTES } from '@/constants'
import { getPublicSchools } from '@/lib/api/public'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Đăng ký',
    description:
      'Tạo tài khoản {siteName} miễn phí để luyện thi tiếng Anh và lưu lại kết quả bài làm.',
    keywords: ['đăng ký', 'tạo tài khoản', 'sign up', '{siteName}'],
    canonical: ROUTES.SIGNUP,
  })
}

export default async function SignupPage(): Promise<React.ReactElement> {
  const schoolsRes = await getPublicSchools()
  const schools = schoolsRes.ok ? schoolsRes.data : []

  return (
    <AuthPageShell>
      <Suspense fallback={null}>
        <SignupForm schools={schools} />
      </Suspense>
    </AuthPageShell>
  )
}
