import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'

import { AuthPageShell } from '@/components/auth/auth-page-shell'
import { GoogleCallbackView } from '@/components/auth/google-callback-view'
import { ROUTES } from '@/constants'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Auth.Callback')
  return fetchPageSiteMetadata({
    title: t('heading'),
    description: t('subtitle'),
    keywords: ['google oauth', 'đăng nhập google', '{siteName}'],
    canonical: ROUTES.AUTH_CALLBACK,
  })
}

export default function GoogleAuthCallbackPage(): React.ReactElement {
  return (
    <AuthPageShell>
      <Suspense fallback={null}>
        <GoogleCallbackView />
      </Suspense>
    </AuthPageShell>
  )
}
