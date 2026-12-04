import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { AccountProfileForm } from '@/components/auth'
import { SiteConfigProvider } from '@/providers/site-config-provider'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/account',
}))

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  uploadMutateAsync: vi.fn(),
  requestEmailMutateAsync: vi.fn(),
  verifyEmailMutateAsync: vi.fn(),
  profile: {
    id: 5,
    username: 'hocvien5',
    role: 'USER',
    fullName: 'Nguyễn Văn An',
    email: 'an@test.com',
    avatar: '',
    schoolId: 1,
    school: { id: 1, name: 'TH Kim Liên', city: 'Hà Nội' },
    emailVerified: false,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
}))

vi.mock('@/hooks', () => ({
  useMyProfile: () => ({
    data: mocks.profile,
    isLoading: false,
    error: null,
  }),
  useUpdateProfile: () => ({
    mutate: mocks.mutate,
    isPending: false,
    isSuccess: false,
    error: null,
  }),
  useUploadAvatar: () => ({
    mutateAsync: mocks.uploadMutateAsync,
    isPending: false,
  }),
  useRequestEmailVerification: () => ({
    mutateAsync: mocks.requestEmailMutateAsync,
    isPending: false,
  }),
  useVerifyEmail: () => ({
    mutateAsync: mocks.verifyEmailMutateAsync,
    isPending: false,
  }),
}))

describe('AccountProfileForm', () => {
  beforeEach(() => {
    mocks.mutate.mockReset()
    mocks.uploadMutateAsync.mockReset()
    mocks.requestEmailMutateAsync.mockReset()
    mocks.verifyEmailMutateAsync.mockReset()
    mocks.profile.avatar = ''
    mocks.profile.emailVerified = false
  })

  afterEach(() => {
    cleanup()
  })

  it('hiển thị hồ sơ hiện tại và gửi cập nhật fullName + schoolId', async () => {
    render(
      <AccountProfileForm
        schools={[
          { id: 1, name: 'TH Kim Liên', city: 'Hà Nội' },
          { id: 2, name: 'TH Chu Văn An', city: 'Hà Nội' },
        ]}
      />,
    )

    expect(screen.getByText('@hocvien5')).toBeInTheDocument()
    expect(screen.getByText('an@test.com')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Họ và tên'), {
      target: { value: '  Nguyễn Minh Anh  ' },
    })
    fireEvent.change(screen.getByLabelText(/Trường học/i), {
      target: { value: '2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() => {
      expect(mocks.mutate).toHaveBeenCalledWith({
        fullName: 'Nguyễn Minh Anh',
        schoolId: 2,
        avatar: '',
      })
    })
  })

  it('cho phép chọn avatar có sẵn, tải ảnh đại diện lên server và xóa ảnh', async () => {
    mocks.uploadMutateAsync.mockResolvedValue({
      url: 'https://cdn.example.com/avatar/u5.png',
    })

    render(
      <AccountProfileForm schools={[{ id: 1, name: 'TH Kim Liên', city: 'Hà Nội' }]} />,
    )

    fireEvent.click(screen.getByRole('button', { name: /Chọn avatar Kẹo Ngọt/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))

    await waitFor(() => {
      expect(mocks.mutate).toHaveBeenCalledWith({
        fullName: 'Nguyễn Văn An',
        schoolId: 1,
        avatar: '/assets/planets/planet_candy_wonderland.webp',
      })
    })

    const badFile = new File(['<svg></svg>'], 'bad.svg', { type: 'image/svg+xml' })
    fireEvent.change(screen.getByLabelText(/Tải ảnh đại diện/i), {
      target: { files: [badFile] },
    })
    expect(mocks.uploadMutateAsync).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/PNG|JPG|WEBP/i)

    const pngFile = new File([new Uint8Array([137, 80, 78, 71])], 'avatar.png', {
      type: 'image/png',
    })
    fireEvent.change(screen.getByLabelText(/Tải ảnh đại diện/i), {
      target: { files: [pngFile] },
    })

    await waitFor(() => {
      expect(mocks.uploadMutateAsync).toHaveBeenCalledWith(pngFile)
    })

    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))
    await waitFor(() => {
      expect(mocks.mutate).toHaveBeenLastCalledWith({
        fullName: 'Nguyễn Văn An',
        schoolId: 1,
        avatar: 'https://cdn.example.com/avatar/u5.png',
      })
    })

    fireEvent.click(screen.getByRole('button', { name: /Xóa ảnh đại diện/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))
    await waitFor(() => {
      expect(mocks.mutate).toHaveBeenLastCalledWith({
        fullName: 'Nguyễn Văn An',
        schoolId: 1,
        avatar: '',
      })
    })
  })

  it('hiển thị trạng thái xác minh email và cho gửi/xác nhận mã xác minh', async () => {
    mocks.requestEmailMutateAsync.mockResolvedValue({ sentTo: 'an@test.com' })
    mocks.verifyEmailMutateAsync.mockResolvedValue({
      ...mocks.profile,
      emailVerified: true,
    })
    render(<AccountProfileForm schools={[]} />)

    expect(screen.getByText('Chưa xác minh')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Xác minh / Đổi email' }))
    fireEvent.click(screen.getByRole('button', { name: 'Gửi mã xác minh' }))

    await waitFor(() => {
      expect(mocks.requestEmailMutateAsync).toHaveBeenCalledWith({ email: 'an@test.com' })
    })

    fireEvent.change(screen.getByLabelText('Mã xác minh email'), {
      target: { value: 'tok-123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận mã' }))

    await waitFor(() => {
      expect(mocks.verifyEmailMutateAsync).toHaveBeenCalledWith('tok-123')
    })
    expect(screen.getByText('Email tài khoản đã được xác minh.')).toBeInTheDocument()
  })

  it('hiển thị tiếng Anh khi locale là en', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={qc}>
        <SiteConfigProvider initialData={DEFAULT_SITE_CONFIG_CLIENT} initialLocale="en">
          <AccountProfileForm schools={[{ id: 1, name: 'TH Kim Liên', city: 'Hà Nội' }]} />
        </SiteConfigProvider>
      </QueryClientProvider>,
    )

    expect(screen.getByText('ACCOUNT PROFILE')).toBeInTheDocument()
    expect(screen.getByLabelText('Full name')).toBeInTheDocument()
    expect(screen.getByLabelText(/School/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Upload avatar/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument()
  })
})
