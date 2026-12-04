'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { canAccessAdminPath, isStaffRole } from '@/components/admin/shell/admin-nav'
import { NotFoundView } from '@/components/common'
import { ROUTES } from '@/constants'
import { useAuthStore } from '@/store/auth-store'

export interface RequireAdminProps {
  children: React.ReactNode
}

/**
 * UX guard for /admin/* supporting ADMIN and TEACHER roles. Backend StaffGuard/AdminGuard remain
 * the security boundary.
 */
export function RequireAdmin({ children }: RequireAdminProps): React.ReactElement {
  const pathname = usePathname() || '/admin'
  const role = useAuthStore((state) => state.user?.role)
  if (!isStaffRole(role)) return <NotFoundView />
  if (!canAccessAdminPath(pathname, role)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">Không có quyền truy cập mục này</h1>
          <p className="mt-2 text-sm text-slate-600">
            Tài khoản Giáo viên (TEACHER) được phân quyền quản lý Đề thi, Kho câu hỏi, Chấm bài, Từ vựng, Ngữ pháp và Media. Cấu hình hệ thống chỉ dành cho Quản trị viên (ADMIN).
          </p>
          <Link
            href={ROUTES.ADMIN_HOME}
            className="mt-5 inline-flex rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Về Tổng quan CMS
          </Link>
        </div>
      </div>
    )
  }
  return <>{children}</>
}
