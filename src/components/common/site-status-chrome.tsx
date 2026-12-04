'use client'

import { Wrench, X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, type ReactElement } from 'react'

import { ROUTES } from '@/constants'
import { safeExternalUrl, sanitizeHexColor, toTelHref } from '@/lib/site-config'
import { useSiteConfig } from '@/providers/site-config-provider'
import type { AdminSiteConfig } from '@/schemas/admin-site-config'
import { useAuthStore } from '@/store/auth-store'

function resolveDisabledFeature(
  pathname: string,
  features: AdminSiteConfig['features'],
): { title: string; description: string } | null {
  if (pathname.startsWith('/challenges') && !features.challenges) {
    return {
      title: 'Đấu trường hiện đang tạm đóng',
      description: 'Quản trị viên đã tạm tắt phân hệ Thách đấu 1v1. Vui lòng quay lại sau.',
    }
  }
  if (pathname.startsWith('/speaking') && !features.speaking) {
    return {
      title: 'Luyện Nói đang tạm khóa',
      description: 'Phân hệ Speaking hiện không mở cho học viên.',
    }
  }
  if (pathname.startsWith('/write') && !features.writing) {
    return {
      title: 'Luyện Viết đang tạm khóa',
      description: 'Phân hệ Writing hiện không mở cho học viên.',
    }
  }
  if (pathname.startsWith('/placement-test') && !features.placement) {
    return {
      title: 'Kiểm tra trình độ đang tạm khóa',
      description: 'Bài kiểm tra trình độ hiện tạm thời chưa khả dụng.',
    }
  }
  if (pathname.startsWith('/vocab') && !features.vocab) {
    return {
      title: 'Kho từ vựng đang tạm khóa',
      description: 'Quản trị viên hiện đang tạm ẩn tính năng Kho từ vựng.',
    }
  }
  if (pathname.startsWith('/signup') && !features.allowRegister) {
    return {
      title: 'Tạm khóa tự đăng ký tài khoản',
      description:
        'Hệ thống hiện chỉ sử dụng tài khoản được trung tâm / nhà trường cấp sẵn. Vui lòng đăng nhập hoặc liên hệ hỗ trợ.',
    }
  }
  return null
}

function isBypassRoute(pathname: string): boolean {
  return (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/auth') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password')
  )
}

export function SiteStatusChrome({ children }: { children: React.ReactNode }): ReactElement {
  const pathname = usePathname() || '/'
  const { config } = useSiteConfig()
  const user = useAuthStore((state) => state.user)
  const [bannerDismissed, setBannerDismissed] = useState(false)

  const bypass = isBypassRoute(pathname) || user?.role === 'ADMIN'
  const logoSrc = safeExternalUrl(config.globalAssets.logo)
  const telHref = toTelHref(config.contact.hotline)
  const brandName = config.siteInfo.siteName.trim() || 'luyenthiao.com'

  if (!bypass && config.maintenance.enabled) {
    return (
      <main className="flex min-h-screen w-full items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-slate-900">
        <div className="w-full max-w-md rounded-3xl border border-white/20 bg-white/95 p-8 text-center shadow-2xl">
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={brandName}
              className="mx-auto mb-4 h-14 w-auto object-contain"
            />
          ) : null}
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
            <Wrench className="size-7" aria-hidden="true" />
          </div>
          <h1 className="font-heading text-2xl font-black text-slate-900">
            {brandName} đang bảo trì
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {config.maintenance.message}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs">
            {telHref && (
              <a
                href={telHref}
                className="rounded-xl bg-amber-50 px-3.5 py-2 font-bold text-amber-800 hover:bg-amber-100"
              >
                Hotline: {config.contact.hotline}
              </a>
            )}
            <Link
              href={ROUTES.LOGIN}
              className="rounded-xl border border-slate-200 px-3.5 py-2 font-semibold text-slate-600 hover:bg-slate-50"
            >
              Đăng nhập Quản trị
            </Link>
          </div>
        </div>
      </main>
    )
  }

  const disabledFeature = !pathname.startsWith('/admin')
    ? resolveDisabledFeature(pathname, config.features)
    : null

  if (disabledFeature) {
    return (
      <main className="flex min-h-screen w-full items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg">
          <h1 className="font-heading text-xl font-black text-slate-900">
            {disabledFeature.title}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            {disabledFeature.description}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href={ROUTES.HOME}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
            >
              Về trang chủ
            </Link>
            {pathname.startsWith('/signup') && (
              <Link
                href={ROUTES.LOGIN}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Đăng nhập
              </Link>
            )}
          </div>
        </div>
      </main>
    )
  }

  const showAnnouncement =
    !pathname.startsWith('/admin') &&
    !bannerDismissed &&
    config.announcement.enabled &&
    Boolean(config.announcement.text.trim())

  const safeLink = safeExternalUrl(config.announcement.linkUrl)
  const safeBg = sanitizeHexColor(config.announcement.bgColor, '#f59e0b')

  return (
    <>
      {showAnnouncement && (
        <div
          role="region"
          aria-label="Thông báo hệ thống"
          style={{ backgroundColor: safeBg }}
          className="fixed top-2 left-1/2 z-[60] flex max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-full px-4 py-1.5 text-xs font-bold text-white shadow-lg"
        >
          <span className="truncate">{config.announcement.text}</span>
          {safeLink && config.announcement.linkText.trim() && (
            <Link
              href={safeLink}
              className="shrink-0 rounded-full bg-white/25 px-2.5 py-0.5 text-[11px] font-extrabold text-white underline-offset-2 hover:bg-white/35 hover:underline"
            >
              {config.announcement.linkText}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Đóng thông báo"
            className="shrink-0 cursor-pointer rounded-full p-0.5 text-white/85 hover:bg-white/20 hover:text-white"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}
      {children}
    </>
  )
}
