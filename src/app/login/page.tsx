import type { Metadata } from 'next'
import { Suspense } from 'react'

import { AuthPageShell } from '@/components/auth/auth-page-shell'
import { LoginForm } from '@/components/auth/login-form'
import { ROUTES } from '@/constants'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Đăng nhập',
    description:
      'Đăng nhập tài khoản {siteName} để làm bài thi thử và theo dõi tiến độ luyện tiếng Anh.',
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
