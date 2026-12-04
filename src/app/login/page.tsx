import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'

import { AuthPageShell } from '@/components/auth/auth-page-shell'
import { LoginForm } from '@/components/auth/login-form'
import { ROUTES } from '@/constants'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Meta')
  return fetchPageSiteMetadata({
    title: t('loginTitle'),
    description: t('loginDescription', { siteName: '{siteName}' }),
    keywords: ['đăng nhập', 'login', '{siteName}'],
    canonical: ROUTES.LOGIN,
  })
}

export default function LoginPage(): React.ReactElement {
  return (
    <AuthPageShell>
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthPageShell>
  )
}
