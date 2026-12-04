import {
  Bell,
  BookMarked,
  BookOpen,
  Building2,
  ClipboardCheck,
  Database,
  FileText,
  Globe,
  History,
  ImageIcon,
  LayoutDashboard,
  ShieldCheck,
  Sliders,
  Swords,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react'

export type AdminNavBadgeKey = 'pendingGrading'

export interface AdminNavItem {
  label: string
  href: string
  icon: LucideIcon
  exact?: boolean
  badgeKey?: AdminNavBadgeKey
  adminOnly?: boolean
}

export interface AdminNavGroup {
  label: string
  items: readonly AdminNavItem[]
}

export function isStaffRole(role: string | undefined | null): boolean {
  return role === 'ADMIN' || role === 'TEACHER'
}

export function canAccessAdminPath(pathname: string, role: string | undefined | null): boolean {
  if (!isStaffRole(role)) return false
  if (role === 'ADMIN') return true
  const matched = ADMIN_NAV.flatMap((g) => g.items).find((item) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`),
  )
  return matched ? !matched.adminOnly : true
}

/** Single source of the admin sidebar menu: adding an admin page means adding one item here. */
export const ADMIN_NAV: readonly AdminNavGroup[] = [
  {
    label: 'Tổng quan',
    items: [
      {
        label: 'Trang tổng quan',
        href: '/admin',
        icon: LayoutDashboard,
        exact: true,
      },
    ],
  },
  {
    label: 'Nội dung & Đánh giá',
    items: [
      { label: 'Đề thi', href: '/admin/exam', icon: FileText },
      { label: 'Kho câu hỏi', href: '/admin/questions', icon: Database },
      {
        label: 'Chấm bài',
        href: '/admin/grading',
        icon: ClipboardCheck,
        badgeKey: 'pendingGrading',
      },
      { label: 'Từ vựng', href: '/admin/vocab', icon: BookOpen },
      { label: 'Ngữ pháp', href: '/admin/grammar', icon: BookMarked },
    ],
  },
  {
    label: 'Thế giới & Giao diện',
    items: [
      { label: 'Hành tinh', href: '/admin/planets', icon: Globe, adminOnly: true },
      { label: 'Thư viện Media', href: '/admin/media', icon: ImageIcon },
      { label: 'Cấu hình trang chủ', href: '/admin/site-config', icon: Sliders, adminOnly: true },
    ],
  },
  {
    label: 'Cộng đồng & Học tập',
    items: [
      { label: 'Nhiệm vụ', href: '/admin/tasks', icon: Trophy, adminOnly: true },
      { label: 'Trường học', href: '/admin/schools', icon: Building2, adminOnly: true },
      { label: 'Thông báo', href: '/admin/notifications', icon: Bell, adminOnly: true },
      { label: 'Người dùng', href: '/admin/users', icon: Users, adminOnly: true },
    ],
  },
  {
    label: 'Giám sát hệ thống',
    items: [
      { label: 'Lịch sử làm bài', href: '/admin/attempts', icon: History },
      { label: 'Đấu trường & Điểm', href: '/admin/challenges', icon: Swords, adminOnly: true },
      {
        label: 'Nhật ký & Sao lưu',
        href: '/admin/audit-logs',
        icon: ShieldCheck,
        adminOnly: true,
      },
    ],
  },
]
