import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'

import { AuthPageShell } from '@/components/auth/auth-page-shell'
import { SignupForm } from '@/components/auth/signup-form'
import { ROUTES } from '@/constants'
import { getPublicSchools } from '@/lib/api/public'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Meta')
  return fetchPageSiteMetadata({
    title: t('signupTitle'),
    description: t('signupDescription', { siteName: '{siteName}' }),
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
