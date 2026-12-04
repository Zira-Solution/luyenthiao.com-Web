import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { SignupForm } from '@/components/auth/signup-form'
import { SiteConfigProvider } from '@/providers/site-config-provider'
import { useAuthStore } from '@/store/auth-store'

const replace = vi.fn()
const push = vi.fn()
const mutate = vi.fn()
const hardNavigate = vi.fn()
const searchState = { params: new URLSearchParams('') }

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, push }),
  useSearchParams: () => searchState.params,
}))
vi.mock('@/hooks', () => ({
  useRegister: () => ({ mutate, error: null, isPending: false }),
}))
vi.mock('@/lib/navigation', () => ({
  hardNavigate: (to: string) => hardNavigate(to),
}))

describe('SignupForm social buttons', () => {
  beforeEach(() => {
    push.mockReset()
    replace.mockReset()
    mutate.mockReset()
    hardNavigate.mockReset()
    searchState.params = new URLSearchParams('')
    useAuthStore.setState({ status: 'idle', accessToken: null, user: null })
  })
  afterEach(() => {
    cleanup()
    useAuthStore.setState({ status: 'idle', accessToken: null, user: null })
  })

  it('renders the Google button enabled and initiates OAuth from signup', () => {
    searchState.params = new URLSearchParams('redirect=%2Fchallenges')
    render(<SignupForm />)
    const button = screen.getByRole('button', { name: /Google/ }) as HTMLButtonElement
    expect(button.disabled).toBe(false)
    expect(button.textContent).not.toContain('Sắp có')

    fireEvent.click(button)
    expect(mutate).not.toHaveBeenCalled()
    expect(hardNavigate).toHaveBeenCalledTimes(1)
    const targetUrl = new URL(String(hardNavigate.mock.calls[0]?.[0] ?? ''))
    expect(targetUrl.pathname).toBe('/api/auth/google')
    expect(targetUrl.searchParams.get('from')).toBe('signup')
    expect(targetUrl.searchParams.get('redirect')).toBe('/challenges')
  })

  it('renders the Facebook button disabled with a visible coming-soon label', () => {
    render(<SignupForm />)
    const button = screen.getByRole('button', { name: /Facebook/ }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.textContent).toContain('Sắp có')

    fireEvent.click(button)
    expect(mutate).not.toHaveBeenCalled()
    expect(hardNavigate).not.toHaveBeenCalled()
  })

  it('renders oauthError banner when redirected from OAuth error', () => {
    searchState.params = new URLSearchParams('oauthError=google_cancelled')
    render(<SignupForm />)
    expect(screen.getByText('Bạn đã hủy đăng nhập bằng Google.')).toBeInTheDocument()
  })

  it('submits selected schoolId when schools are provided and redirects on auth', async () => {
    render(
      <SignupForm
        schools={[{ id: 7, name: 'THCS Chu Văn An', city: 'Hà Nội' }]}
      />,
    )
    fireEvent.change(screen.getByPlaceholderText('Tên đăng nhập (tối thiểu 3 ký tự)'), {
      target: { value: 'student01' },
    })
    fireEvent.change(screen.getByPlaceholderText('Họ và tên của bạn'), {
      target: { value: 'Nguyen Van A' },
    })
    fireEvent.change(screen.getByPlaceholderText('Địa chỉ email'), {
      target: { value: 'student01@example.com' },
    })
    fireEvent.change(screen.getByPlaceholderText('Mật khẩu (tối thiểu 8 ký tự)'), {
      target: { value: 'password123' },
    })
    fireEvent.change(screen.getByPlaceholderText('Nhập lại mật khẩu xác nhận'), {
      target: { value: 'password123' },
    })
    fireEvent.change(screen.getByLabelText('Trường học (tùy chọn)'), {
      target: { value: '7' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Đăng ký ngay/i }))

    await waitFor(() => {
      expect(mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'student01',
          schoolId: 7,
        }),
        expect.any(Object),
      )
    })

    searchState.params = new URLSearchParams('redirect=%2Fchallenges')
    useAuthStore.setState({ status: 'authenticated', accessToken: 'tok', user: { id: 1, role: 'USER' } })
    render(<SignupForm />)
    await waitFor(() => {
      expect(hardNavigate).toHaveBeenCalledWith('/challenges')
    })
  })

  it('renders English labels when locale is en', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale="en">
          <SignupForm schools={[{ id: 7, name: 'THCS Chu Văn An', city: 'Hà Nội' }]} />
        </SiteConfigProvider>
      </QueryClientProvider>,
    )
    expect(screen.getByPlaceholderText('Username (min 3 characters)')).toBeInTheDocument()
    expect(screen.getByLabelText('School (optional)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Sign up now/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Google/ }).textContent).not.toContain('Coming soon')
    expect(screen.getByRole('button', { name: /Facebook/ }).textContent).toContain('Coming soon')
  })
})
