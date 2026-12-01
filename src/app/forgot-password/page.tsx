import type { Metadata } from 'next'
import Image from 'next/image'

import { ForgotPasswordForm } from '@/components/auth'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Quên mật khẩu',
    description: 'Đặt lại mật khẩu tài khoản {siteName} qua email.',
    keywords: ['quên mật khẩu', 'đặt lại mật khẩu', '{siteName}'],
    canonical: '/forgot-password',
  })
}

export default function ForgotPasswordPage(): React.ReactElement {
  return (
    <main className="bg-page-bg relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div className="absolute inset-0 z-0">
        <Image
          src="/clone-assets/bg.1e17df80.webp"
          alt="Space Background"
          fill
          className="object-cover"
          priority
        />
      </div>
      <div className="relative z-10">
        <ForgotPasswordForm />
      </div>
    </main>
  )
}
