import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { LoginForm } from '@/components/auth/login-form'
import { hardNavigate } from '@/lib/navigation'
import { SiteConfigProvider } from '@/providers/site-config-provider'
import { useAuthStore } from '@/store/auth-store'

const replace = vi.fn()
const push = vi.fn()
const mutate = vi.fn()
let search = 'redirect=/history'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push }),
  useSearchParams: () => new URLSearchParams(search),
}))
vi.mock('@/lib/navigation', () => ({ hardNavigate: vi.fn() }))
vi.mock('@/hooks', () => ({
  useLogin: () => ({ mutate, error: null, isPending: false }),
}))

describe('LoginForm redirect after authentication', () => {
  beforeEach(() => {
    vi.mocked(hardNavigate).mockReset()
    push.mockReset()
    search = 'redirect=/history'
  })
  afterEach(() => {
    cleanup()
    useAuthStore.setState({ accessToken: null, user: null, status: 'idle', signedOut: false })
  })

  it('replaces to the safe redirect target once authenticated', () => {
    useAuthStore.setState({ status: 'authenticated' })
    render(<LoginForm />)
    expect(hardNavigate).toHaveBeenCalledWith('/history')
  })

  it('falls back to / for an unsafe redirect target', () => {
    search = 'redirect=//evil.com'
    useAuthStore.setState({ status: 'authenticated' })
    render(<LoginForm />)
    expect(hardNavigate).toHaveBeenCalledWith('/')
  })

  it('does not navigate while the session is idle', () => {
    useAuthStore.setState({ status: 'idle' })
    render(<LoginForm />)
    expect(hardNavigate).not.toHaveBeenCalled()
  })

  it('navigates exactly once when the session becomes authenticated', () => {
    useAuthStore.setState({ status: 'idle' })
    render(<LoginForm />)
    act(() => useAuthStore.setState({ status: 'authenticated' }))
    expect(hardNavigate).toHaveBeenCalledTimes(1)
    expect(hardNavigate).toHaveBeenCalledWith('/history')
  })
})

describe('LoginForm social button', () => {
  beforeEach(() => {
    vi.mocked(hardNavigate).mockReset()
    push.mockReset()
    replace.mockReset()
    mutate.mockReset()
    search = ''
    useAuthStore.setState({ status: 'idle' })
  })
  afterEach(() => {
    cleanup()
    useAuthStore.setState({ accessToken: null, user: null, status: 'idle', signedOut: false })
  })

  it('renders the Google button enabled and navigates to Backend OAuth endpoint on click', () => {
    search = 'redirect=/history'
    render(<LoginForm />)
    const button = screen.getByRole('button', { name: /Google/ }) as HTMLButtonElement
    expect(button.disabled).toBe(false)
    expect(button.textContent).not.toContain('Sắp có')

    fireEvent.click(button)
    expect(mutate).not.toHaveBeenCalled()
    expect(hardNavigate).toHaveBeenCalledTimes(1)
    const targetUrl = new URL(vi.mocked(hardNavigate).mock.calls[0]?.[0] ?? '')
    expect(targetUrl.pathname).toBe('/api/auth/google')
    expect(targetUrl.searchParams.get('from')).toBe('login')
    expect(targetUrl.searchParams.get('redirect')).toBe('/history')
  })

  it('shows localized oauthError banner when redirected back with error code', () => {
    search = 'oauthError=google_not_configured'
    render(<LoginForm />)
    expect(
      screen.getByText('Đăng nhập Google hiện chưa được bật trên máy chủ.'),
    ).toBeInTheDocument()
  })

  it('renders English labels when locale is en', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale="en">
          <LoginForm />
        </SiteConfigProvider>
      </QueryClientProvider>,
    )
    expect(screen.getByRole('heading', { name: 'Sign In' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument()
    expect(screen.getByText('Forgot password?')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Google/ }).textContent).not.toContain('Coming soon')
  })
})
