import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { AuthPageShell } from '@/components/auth/auth-page-shell'
import { ChangePasswordForm } from '@/components/auth/change-password-form'
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form'
import { ResetPasswordForm } from '@/components/auth/reset-password-form'
import { PlanetCard } from '@/components/dashboard/planet-card'
import { SiteConfigProvider } from '@/providers/site-config-provider'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/login',
}))

vi.mock('@/hooks', () => ({
  useForgotPassword: () => ({ mutate: vi.fn(), isPending: false, isSuccess: false, error: null }),
  useResetPassword: () => ({ mutate: vi.fn(), isPending: false, isSuccess: false, error: null }),
  useChangePassword: () => ({ mutate: vi.fn(), isPending: false, isSuccess: false, error: null }),
}))

function renderInLocale(ui: React.ReactNode, locale: 'vi' | 'en') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale={locale}>
        {ui}
      </SiteConfigProvider>
    </QueryClientProvider>,
  )
}

describe('Wave A Auth & Dashboard secondary components i18n', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders AuthPageShell and LearningGardenScene in English when locale is en', () => {
    renderInLocale(
      <AuthPageShell>
        <div>child-panel</div>
      </AuthPageShell>,
      'en',
    )

    expect(screen.getByRole('link', { name: 'Back to home' })).toBeInTheDocument()
    expect(screen.getByText('Hello little explorer!')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Support & Contact' })).toBeInTheDocument()
  })

  it('renders ForgotPasswordForm, ResetPasswordForm, ChangePasswordForm, and PlanetCard in English', () => {
    renderInLocale(
      <>
        <ForgotPasswordForm />
        <ResetPasswordForm initialToken="abc" />
        <ChangePasswordForm />
        <PlanetCard
          id="p1"
          title="Movers"
          description="Desc"
          image="/clone-assets/media/planet_candy.webp"
          category="A1"
        />
      </>,
      'en',
    )

    expect(screen.getByRole('heading', { name: 'FORGOT PASSWORD' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'SEND REQUEST' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'RESET PASSWORD' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'CHANGE PASSWORD' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'JOIN' })).toBeInTheDocument()
  })
})
