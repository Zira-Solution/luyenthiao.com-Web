import { cleanup, render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { GoogleCallbackView } from '@/components/auth/google-callback-view'
import { ApiError } from '@/lib/api-client'
import { hardNavigate } from '@/lib/navigation'

let search = 'code=ex-code-1&redirect=%2Fchallenges'
const exchangeState = {
  mutate: vi.fn(),
  error: null as Error | null,
}

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
}))
vi.mock('@/lib/navigation', () => ({ hardNavigate: vi.fn() }))
vi.mock('@/hooks/use-google-oauth', () => ({
  useExchangeGoogleOAuth: () => ({
    mutate: exchangeState.mutate,
    error: exchangeState.error,
  }),
}))

describe('GoogleCallbackView', () => {
  beforeEach(() => {
    search = 'code=ex-code-1&redirect=%2Fchallenges'
    exchangeState.error = null
    exchangeState.mutate.mockReset()
    vi.mocked(hardNavigate).mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it('exchanges the code once under StrictMode and navigates to the safe redirect path', () => {
    exchangeState.mutate.mockImplementation(
      (_code: string, opts?: { onSuccess?: () => void }) => {
        opts?.onSuccess?.()
      },
    )

    render(
      <StrictMode>
        <GoogleCallbackView />
      </StrictMode>,
    )

    expect(exchangeState.mutate).toHaveBeenCalledTimes(1)
    expect(exchangeState.mutate).toHaveBeenCalledWith('ex-code-1', expect.any(Object))
    expect(hardNavigate).toHaveBeenCalledWith('/challenges')
  })

  it('falls back to / when redirect target is unsafe', () => {
    search = 'code=ex-code-2&redirect=%2F%2Fevil.com'
    exchangeState.mutate.mockImplementation(
      (_code: string, opts?: { onSuccess?: () => void }) => {
        opts?.onSuccess?.()
      },
    )

    render(<GoogleCallbackView />)
    expect(hardNavigate).toHaveBeenCalledWith('/')
  })

  it('shows missing-code error without calling exchange when code query param is absent', () => {
    search = ''
    render(<GoogleCallbackView />)
    expect(exchangeState.mutate).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Thiếu mã xác thực từ Google, vui lòng thử lại.',
    )
    expect(screen.getByRole('link', { name: 'Quay lại đăng nhập' })).toHaveAttribute('href', '/login')
  })

  it('renders API error message when code exchange fails', () => {
    exchangeState.error = new ApiError('Mã đăng nhập Google đã hết hạn.', 401, null, true)
    render(<GoogleCallbackView />)
    expect(screen.getByRole('alert')).toHaveTextContent('Mã đăng nhập Google đã hết hạn.')
  })
})
