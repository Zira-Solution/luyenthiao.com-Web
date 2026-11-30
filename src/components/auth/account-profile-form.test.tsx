import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AccountProfileForm } from '@/components/auth'

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  profile: {
    id: 5,
    username: 'hocvien5',
    role: 'USER',
    fullName: 'Nguyễn Văn An',
    email: 'an@test.com',
    schoolId: 1,
    school: { id: 1, name: 'TH Kim Liên', city: 'Hà Nội' },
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
}))

describe('AccountProfileForm', () => {
  beforeEach(() => {
    mocks.mutate.mockReset()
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
      })
    })
  })
})
