import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { MobileNavDrawer } from '@/components/common/mobile-nav-drawer'
import { Topbar } from '@/components/common/topbar'
import { ROUTES } from '@/constants'
import { useAuthStore } from '@/store/auth-store'

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  mutate: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: mocks.push }),
}))
vi.mock('@/hooks', () => ({ useLogout: () => ({ mutate: mocks.mutate }) }))
vi.mock('@/components/common/unread-badge', () => ({ UnreadBadge: () => <span /> }))
vi.mock('@/components/common/tasks-badge', () => ({ TasksBadge: () => null }))
vi.mock('@/components/common/nav-rank-stats', () => ({
  NavCoinCard: () => <span />,
  NavRankCard: () => <span />,
}))

describe('Admin CMS shortcut in student navigation', () => {
  beforeEach(() => {
    mocks.push.mockReset()
  })

  afterEach(() => {
    cleanup()
    useAuthStore.setState({ accessToken: null, user: null, status: 'idle' })
  })

  it('shows Quản trị CMS in desktop Topbar dropdown only for ADMIN role and navigates to /admin', () => {
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 't',
      user: { id: 1, role: 'USER', username: 'hocvien' } as never,
    })
    const studentView = render(<Topbar />)
    fireEvent.click(screen.getByRole('button', { name: /hocvien/i }))
    expect(screen.queryByRole('button', { name: /Quản trị CMS/ })).toBeNull()
    studentView.unmount()

    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 't',
      user: { id: 2, role: 'ADMIN', username: 'quanly' } as never,
    })
    render(<Topbar />)
    fireEvent.click(screen.getByRole('button', { name: /quanly/i }))
    fireEvent.click(screen.getByRole('button', { name: /Quản trị CMS/ }))
    expect(mocks.push).toHaveBeenCalledWith(ROUTES.ADMIN_HOME)
  })

  it('shows Quản trị CMS in MobileNavDrawer only for ADMIN role', () => {
    const userView = render(
      <MobileNavDrawer
        isOpen
        onClose={() => {}}
        status="authenticated"
        user={{ id: 1, role: 'USER', username: 'hocvien' }}
        onLogin={() => {}}
        onRegister={() => {}}
        onLogout={() => {}}
      />,
    )
    expect(screen.queryByRole('button', { name: /Quản trị CMS/ })).toBeNull()
    userView.unmount()

    render(
      <MobileNavDrawer
        isOpen
        onClose={() => {}}
        status="authenticated"
        user={{ id: 2, role: 'ADMIN', username: 'quanly' }}
        onLogin={() => {}}
        onRegister={() => {}}
        onLogout={() => {}}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Quản trị CMS/ }))
    expect(mocks.push).toHaveBeenCalledWith(ROUTES.ADMIN_HOME)
  })

  it('navigates to ROUTES.SIGNUP when guest clicks Đăng ký', () => {
    useAuthStore.setState({ status: 'unauthenticated', accessToken: null, user: null })
    render(<Topbar />)
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }))
    expect(mocks.push).toHaveBeenCalledWith(ROUTES.SIGNUP)
  })

  it('displays safe user avatar in Topbar and MobileNavDrawer and ignores unsafe URLs', () => {
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 't',
      user: {
        id: 5,
        role: 'USER',
        username: 'hocvien',
        fullName: 'Bé An',
        avatar: 'https://cdn.example.com/avatar/be-an.png',
      } as never,
    })

    const topbarView = render(<Topbar />)
    expect(screen.getByRole('img', { name: 'Bé An' })).toHaveAttribute(
      'src',
      'https://cdn.example.com/avatar/be-an.png',
    )
    topbarView.unmount()

    render(
      <MobileNavDrawer
        isOpen
        onClose={() => {}}
        status="authenticated"
        user={{
          id: 5,
          role: 'USER',
          username: 'hocvien',
          fullName: 'Bé An',
          avatar: 'javascript:alert(1)',
        }}
        onLogin={() => {}}
        onRegister={() => {}}
        onLogout={() => {}}
      />,
    )
    expect(screen.queryByRole('img', { name: 'Bé An' })).toBeNull()
  })
})
