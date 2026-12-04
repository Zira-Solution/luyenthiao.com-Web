'use client'

import {
  AlertTriangle,
  Megaphone,
  Palette,
  Plus,
  Search,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Type,
} from 'lucide-react'
import { useState, type ReactElement } from 'react'

import { sanitizeHexColor } from '@/lib/site-config'
import { cn } from '@/lib/utils'
import type { AdminSiteConfig } from '@/schemas/admin-site-config'

type SiteConfigUpdater = (updater: (prev: AdminSiteConfig) => AdminSiteConfig) => void

const FEATURE_META: readonly {
  key: keyof AdminSiteConfig['features']
  label: string
  description: string
}[] = [
  {
    key: 'challenges',
    label: 'Đấu trường 1v1 (Challenges)',
    description: 'Hiển thị menu và cho phép học viên tạo/vào phòng thi đấu trực tuyến.',
  },
  {
    key: 'speaking',
    label: 'Luyện Nói (Speaking)',
    description: 'Bật phân hệ luyện nói theo đề Speaking & thu âm microphone.',
  },
  {
    key: 'writing',
    label: 'Luyện Viết (Writing)',
    description: 'Bật phân hệ bài viết luận & nộp bài tự luận.',
  },
  {
    key: 'placement',
    label: 'Kiểm tra trình độ (Placement Test)',
    description: 'Hiển thị nút kiểm tra trình độ đầu vào trên thanh điều hướng dưới.',
  },
  {
    key: 'vocab',
    label: 'Kho từ vựng (Vocab Bank)',
    description: 'Bật trang tra cứu kho từ vựng công khai và sổ tay học từ.',
  },
  {
    key: 'grammar',
    label: 'Thư viện Ngữ pháp (Grammar)',
    description: 'Bật tab ngữ pháp công thức & ví dụ trong Sổ tay.',
  },
  {
    key: 'allowRegister',
    label: 'Cho phép đăng ký tài khoản mới',
    description: 'Tắt khi trung tâm tự cấp tài khoản qua Admin, khóa form /signup & API đăng ký.',
  },
]

const CURATED_TEXT_KEYS: readonly {
  path: string
  label: string
  defaultVi: string
  defaultEn: string
}[] = [
  { path: 'Topbar.practice', label: 'Nút chính Topbar', defaultVi: 'Luyện tập', defaultEn: 'Practice' },
  { path: 'Topbar.challenge', label: 'Nút Thách đấu Topbar', defaultVi: 'Thách đấu', defaultEn: 'Challenge' },
  { path: 'Topbar.writing', label: 'Nút Writing Topbar', defaultVi: 'Writing', defaultEn: 'Writing' },
  { path: 'Topbar.speaking', label: 'Nút Speaking Topbar', defaultVi: 'Speaking', defaultEn: 'Speaking' },
  { path: 'Topbar.vocabulary', label: 'Nút Vocabulary Topbar', defaultVi: 'Vocabulary', defaultEn: 'Vocabulary' },
  {
    path: 'Dashboard.exploreNow',
    label: 'Nút vào hành tinh',
    defaultVi: 'KHÁM PHÁ NGAY',
    defaultEn: 'EXPLORE NOW',
  },
  {
    path: 'Dashboard.comingSoon',
    label: 'Nhãn hành tinh sắp mở',
    defaultVi: 'SẮP RA MẮT',
    defaultEn: 'COMING SOON',
  },
  {
    path: 'Auth.Signup.heading',
    label: 'Tiêu đề trang Đăng ký',
    defaultVi: 'Đăng ký tài khoản',
    defaultEn: 'Create an account',
  },
  {
    path: 'Auth.Signup.subtitle',
    label: 'Phụ đề trang Đăng ký',
    defaultVi: 'Cùng khám phá vương quốc học tập diệu kỳ!',
    defaultEn: 'Explore the magical English learning kingdom!',
  },
]

const COLOR_PRESETS: readonly { name: string; primary: string; accent: string }[] = [
  { name: 'Violet Hoàng gia (Mặc định)', primary: '#6534b5', accent: '#f59e0b' },
  { name: 'Cobalt Học thuật', primary: '#1d4ed8', accent: '#0ea5e9' },
  { name: 'Emerald Tươi sáng', primary: '#047857', accent: '#f59e0b' },
  { name: 'Rose Năng động', primary: '#be185d', accent: '#fb923c' },
]

export function FeaturesMaintenancePanel({
  draft,
  onUpdate,
}: {
  draft: AdminSiteConfig
  onUpdate: SiteConfigUpdater
}): ReactElement {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-1 text-sm font-semibold text-slate-900">Bật / Tắt từng phân hệ Website</h3>
        <p className="mb-3 text-xs text-slate-500">
          Ẩn nhanh các tính năng chưa mở khóa với học viên hoặc khóa tự đăng ký tài khoản khi trung tâm tự cấp.
        </p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {FEATURE_META.map((item) => {
            const enabled = draft.features[item.key]
            return (
              <button
                key={item.key}
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() =>
                  onUpdate((prev) => ({
                    ...prev,
                    features: { ...prev.features, [item.key]: !enabled },
                  }))
                }
                className={cn(
                  'flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors',
                  enabled
                    ? 'border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50/70'
                    : 'border-slate-200 bg-slate-50 hover:bg-slate-100/70',
                )}
              >
                <div>
                  <p className="text-xs font-semibold text-slate-900">{item.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.description}</p>
                </div>
                {enabled ? (
                  <ToggleRight className="size-7 shrink-0 text-emerald-600" aria-hidden="true" />
                ) : (
                  <ToggleLeft className="size-7 shrink-0 text-slate-400" aria-hidden="true" />
                )}
              </button>
            )
          })}
        </div>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Chế độ bảo trì (Maintenance Mode)</h3>
              <p className="text-xs text-slate-600">
                Khi bật, tất cả trang học viên sẽ hiển thị màn hình thông báo bảo trì; trang Admin & Đăng nhập vẫn truy cập bình thường.
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={draft.maintenance.enabled}
            onClick={() =>
              onUpdate((prev) => ({
                ...prev,
                maintenance: { ...prev.maintenance, enabled: !prev.maintenance.enabled },
              }))
            }
            className={cn(
              'inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors',
              draft.maintenance.enabled
                ? 'border-rose-300 bg-rose-600 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
            )}
          >
            {draft.maintenance.enabled ? 'Đang BẬT bảo trì' : 'Đang TẮT'}
          </button>
        </div>

        <div className="mt-3">
          <label
            htmlFor="maintenance-message-input"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Nội dung thông báo hiển thị cho học viên
          </label>
          <textarea
            id="maintenance-message-input"
            rows={2}
            maxLength={400}
            value={draft.maintenance.message}
            onChange={(e) =>
              onUpdate((prev) => ({
                ...prev,
                maintenance: { ...prev.maintenance, message: e.target.value },
              }))
            }
            className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>
      </div>
    </div>
  )
}

export function AnnouncementThemePanel({
  draft,
  onUpdate,
}: {
  draft: AdminSiteConfig
  onUpdate: SiteConfigUpdater
}): ReactElement {
  const safePrimary = sanitizeHexColor(draft.theme.primaryColor, '#6534b5')
  const safeAccent = sanitizeHexColor(draft.theme.accentColor, '#f59e0b')
  const safeBanner = sanitizeHexColor(draft.announcement.bgColor, '#f59e0b')

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="size-4 text-amber-600" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">Thanh thông báo đầu trang (Announcement Bar)</h3>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={draft.announcement.enabled}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  announcement: { ...prev.announcement, enabled: e.target.checked },
                }))
              }
              className="size-4 rounded border-slate-300"
            />
            Hiển thị banner toàn site
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700">Nội dung thông báo</label>
            <input
              type="text"
              maxLength={240}
              placeholder="Ví dụ: Khai giảng khóa luyện thi Starters/Movers tháng 12 — Đăng ký ngay!"
              value={draft.announcement.text}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  announcement: { ...prev.announcement, text: e.target.value },
                }))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Chữ nút liên kết (tùy chọn)</label>
            <input
              type="text"
              maxLength={60}
              placeholder="Xem chi tiết"
              value={draft.announcement.linkText}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  announcement: { ...prev.announcement, linkText: e.target.value },
                }))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">URL liên kết (https:// hoặc /path)</label>
            <input
              type="text"
              maxLength={500}
              placeholder="https://... hoặc /challenges"
              value={draft.announcement.linkUrl}
              onChange={(e) =>
                onUpdate((prev) => ({
                  ...prev,
                  announcement: { ...prev.announcement, linkUrl: e.target.value },
                }))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Màu nền banner</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Chọn màu nền banner"
                value={safeBanner}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    announcement: { ...prev.announcement, bgColor: e.target.value },
                  }))
                }
                className="h-9 w-12 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
              />
              <input
                type="text"
                maxLength={7}
                value={draft.announcement.bgColor}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    announcement: { ...prev.announcement, bgColor: e.target.value },
                  }))
                }
                className="w-32 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center gap-2">
          <Palette className="size-4 text-indigo-600" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-900">Bảng màu thương hiệu (CSS Theme Variables)</h3>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {COLOR_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() =>
                onUpdate((prev) => ({
                  ...prev,
                  theme: { primaryColor: preset.primary, accentColor: preset.accent },
                }))
              }
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <span
                className="size-3.5 rounded-full border border-white shadow-xs"
                style={{ backgroundColor: preset.primary }}
              />
              <span
                className="size-3.5 rounded-full border border-white shadow-xs"
                style={{ backgroundColor: preset.accent }}
              />
              {preset.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Màu chủ đạo (--brand-primary)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Màu chủ đạo"
                value={safePrimary}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    theme: { ...prev.theme, primaryColor: e.target.value },
                  }))
                }
                className="h-9 w-12 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
              />
              <input
                type="text"
                maxLength={7}
                value={draft.theme.primaryColor}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    theme: { ...prev.theme, primaryColor: e.target.value },
                  }))
                }
                className="w-36 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Màu nhấn (--brand-accent)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Màu nhấn"
                value={safeAccent}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    theme: { ...prev.theme, accentColor: e.target.value },
                  }))
                }
                className="h-9 w-12 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
              />
              <input
                type="text"
                maxLength={7}
                value={draft.theme.accentColor}
                onChange={(e) =>
                  onUpdate((prev) => ({
                    ...prev,
                    theme: { ...prev.theme, accentColor: e.target.value },
                  }))
                }
                className="w-36 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-900"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export function TextOverridesPanel({
  draft,
  onUpdate,
}: {
  draft: AdminSiteConfig
  onUpdate: SiteConfigUpdater
}): ReactElement {
  const [search, setSearch] = useState('')
  const [customPath, setCustomPath] = useState('')
  const [customVi, setCustomVi] = useState('')
  const [customEn, setCustomEn] = useState('')

  const setOverride = (path: string, lang: 'vi' | 'en', val: string) => {
    onUpdate((prev) => {
      const existing = prev.textOverrides[path] ?? {}
      const nextEntry = { ...existing, [lang]: val }
      const nextMap = { ...prev.textOverrides }
      if (!nextEntry.vi?.trim() && !nextEntry.en?.trim()) {
        delete nextMap[path]
      } else {
        nextMap[path] = nextEntry
      }
      return { ...prev, textOverrides: nextMap }
    })
  }

  const handleAddCustom = () => {
    const cleaned = customPath.trim()
    if (!cleaned || (!customVi.trim() && !customEn.trim())) return
    onUpdate((prev) => ({
      ...prev,
      textOverrides: {
        ...prev.textOverrides,
        [cleaned]: {
          ...(customVi.trim() ? { vi: customVi.trim() } : {}),
          ...(customEn.trim() ? { en: customEn.trim() } : {}),
        },
      },
    }))
    setCustomPath('')
    setCustomVi('')
    setCustomEn('')
  }

  const removeOverride = (path: string) => {
    onUpdate((prev) => {
      const nextMap = { ...prev.textOverrides }
      delete nextMap[path]
      return { ...prev, textOverrides: nextMap }
    })
  }

  const curatedPaths = new Set(CURATED_TEXT_KEYS.map((k) => k.path))
  const extraEntries = Object.entries(draft.textOverrides).filter(([p]) => !curatedPaths.has(p))
  const q = search.trim().toLowerCase()
  const visibleCurated = CURATED_TEXT_KEYS.filter(
    (item) =>
      !q ||
      item.label.toLowerCase().includes(q) ||
      item.path.toLowerCase().includes(q) ||
      item.defaultVi.toLowerCase().includes(q),
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Type className="size-4 text-slate-600" aria-hidden="true" />
          <p className="text-xs text-slate-600">
            Ghi đè câu chữ giao diện trực tiếp từ Admin (để trống để giữ mặc định hệ thống).
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm từ khóa..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-900"
          />
        </div>
      </div>

      <div className="space-y-2.5">
        {visibleCurated.map((item) => {
          const cur = draft.textOverrides[item.path]
          return (
            <div
              key={item.path}
              className="grid grid-cols-1 gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 md:grid-cols-[200px_1fr_1fr]"
            >
              <div>
                <p className="text-xs font-semibold text-slate-800">{item.label}</p>
                <p className="font-mono text-[10px] text-slate-500">{item.path}</p>
              </div>
              <input
                type="text"
                value={cur?.vi ?? ''}
                placeholder={`Mặc định: ${item.defaultVi}`}
                onChange={(e) => setOverride(item.path, 'vi', e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900"
              />
              <input
                type="text"
                value={cur?.en ?? ''}
                placeholder={`Default: ${item.defaultEn}`}
                onChange={(e) => setOverride(item.path, 'en', e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900"
              />
            </div>
          )
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <h4 className="mb-2 text-xs font-semibold text-slate-800">Thêm key tùy chỉnh nâng cao (dot-path trong messages/*.json)</h4>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <input
            type="text"
            value={customPath}
            onChange={(e) => setCustomPath(e.target.value)}
            placeholder="VD: Home.heroSubtitle"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900"
          />
          <input
            type="text"
            value={customVi}
            onChange={(e) => setCustomVi(e.target.value)}
            placeholder="Tiếng Việt"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900"
          />
          <input
            type="text"
            value={customEn}
            onChange={(e) => setCustomEn(e.target.value)}
            placeholder="English"
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900"
          />
          <button
            type="button"
            onClick={handleAddCustom}
            className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
          >
            <Plus className="size-3.5" />
            Thêm
          </button>
        </div>

        {extraEntries.length > 0 && (
          <div className="mt-3 space-y-2">
            {extraEntries.map(([path, pair]) => (
              <div
                key={path}
                className="grid grid-cols-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 sm:grid-cols-[200px_1fr_1fr_auto]"
              >
                <span className="truncate font-mono text-[11px] font-semibold text-slate-700">{path}</span>
                <input
                  type="text"
                  value={pair.vi ?? ''}
                  onChange={(e) => setOverride(path, 'vi', e.target.value)}
                  placeholder="Tiếng Việt"
                  className="rounded border border-slate-200 bg-white px-2.5 py-1 text-xs"
                />
                <input
                  type="text"
                  value={pair.en ?? ''}
                  onChange={(e) => setOverride(path, 'en', e.target.value)}
                  placeholder="English"
                  className="rounded border border-slate-200 bg-white px-2.5 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeOverride(path)}
                  aria-label={`Xóa ${path}`}
                  className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function SiteConfigPreviewCard({ draft }: { draft: AdminSiteConfig }): ReactElement {
  const safePrimary = sanitizeHexColor(draft.theme.primaryColor, '#6534b5')
  const safeAccent = sanitizeHexColor(draft.theme.accentColor, '#f59e0b')
  const safeBanner = sanitizeHexColor(draft.announcement.bgColor, '#f59e0b')

  return (
    <div className="mb-4 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2">
        <span className="text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
          Xem trước trực tiếp trang học viên
        </span>
        <div className="flex items-center gap-2 text-[11px]">
          {draft.maintenance.enabled && (
            <span className="rounded-full bg-rose-100 px-2 py-0.5 font-semibold text-rose-700">
              Chế độ bảo trì ĐANG BẬT
            </span>
          )}
          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
            Đăng ký: {draft.features.allowRegister ? 'Mở' : 'Khóa'}
          </span>
        </div>
      </div>

      {draft.announcement.enabled && (
        <div
          className="px-4 py-1.5 text-center text-xs font-semibold text-white"
          style={{ backgroundColor: safeBanner }}
        >
          {draft.announcement.text.trim() || 'Nội dung banner thông báo mẫu...'}
          {draft.announcement.linkText.trim() && (
            <span className="ml-2 underline">{draft.announcement.linkText}</span>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5">
          {draft.globalAssets.logo ? (
            <img
              src={draft.globalAssets.logo}
              alt={draft.siteInfo.siteName}
              className="size-8 rounded-lg border border-slate-200 object-contain"
            />
          ) : null}
          <div>
            <p className="text-sm font-bold text-slate-900">{draft.siteInfo.siteName || 'luyenthiao.com'}</p>
            <p className="text-[11px] text-slate-500">{draft.siteInfo.tagline}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="rounded-full px-3 py-1 text-[11px] font-bold text-white"
            style={{ backgroundColor: safePrimary }}
          >
            {draft.textOverrides['Topbar.practice']?.vi?.trim() || 'Luyện tập'}
          </span>
          <span
            className="rounded-full px-3 py-1 text-[11px] font-bold text-white"
            style={{ backgroundColor: safeAccent }}
          >
            {draft.siteInfo.brandBadge || 'LUYỆN THI ẢO'}
          </span>
        </div>
      </div>
    </div>
  )
}

export function AiConfigPanel({
  draft,
  onUpdate,
}: {
  draft: AdminSiteConfig
  onUpdate: SiteConfigUpdater
}): ReactElement {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <button
          type="button"
          role="switch"
          aria-checked={draft.aiConfig.enabled}
          onClick={() =>
            onUpdate((prev) => ({
              ...prev,
              aiConfig: { ...prev.aiConfig, enabled: !prev.aiConfig.enabled },
            }))
          }
          className={cn(
            'flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors',
            draft.aiConfig.enabled
              ? 'border-indigo-200 bg-indigo-50/50 hover:bg-indigo-50'
              : 'border-slate-200 bg-slate-50 hover:bg-slate-100',
          )}
        >
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
              <Sparkles className="size-4 text-indigo-600" aria-hidden="true" />
              Bật AI Gợi ý chấm Speaking & Writing
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Cho phép sử dụng Gemini / OpenAI gợi ý điểm và nhận xét trong trang Chấm bài.
            </p>
          </div>
          {draft.aiConfig.enabled ? (
            <ToggleRight className="size-7 shrink-0 text-indigo-600" aria-hidden="true" />
          ) : (
            <ToggleLeft className="size-7 shrink-0 text-slate-400" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={draft.aiConfig.autoGradeOnSubmit}
          onClick={() =>
            onUpdate((prev) => ({
              ...prev,
              aiConfig: {
                ...prev.aiConfig,
                autoGradeOnSubmit: !prev.aiConfig.autoGradeOnSubmit,
              },
            }))
          }
          className={cn(
            'flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-4 text-left transition-colors',
            draft.aiConfig.autoGradeOnSubmit
              ? 'border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50'
              : 'border-slate-200 bg-slate-50 hover:bg-slate-100',
          )}
        >
          <div>
            <p className="text-xs font-semibold text-slate-900">
              Tự động gợi ý AI ngay khi học viên nộp bài
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Tắt nếu giáo viên muốn chủ động bấm &quot;Gợi ý AI&quot; từng bài để tiết kiệm chi phí API.
            </p>
          </div>
          {draft.aiConfig.autoGradeOnSubmit ? (
            <ToggleRight className="size-7 shrink-0 text-emerald-600" aria-hidden="true" />
          ) : (
            <ToggleLeft className="size-7 shrink-0 text-slate-400" aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <label
            htmlFor="ai-writing-prompt"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Hướng dẫn / Rubric bổ sung cho bài Writing
          </label>
          <textarea
            id="ai-writing-prompt"
            rows={5}
            maxLength={2000}
            placeholder="VD: Chấm khắt khe lỗi chia thì hiện tại đơn; khuyến khích học viên dùng từ nối (and, but, because)..."
            value={draft.aiConfig.writingPrompt}
            onChange={(e) =>
              onUpdate((prev) => ({
                ...prev,
                aiConfig: { ...prev.aiConfig, writingPrompt: e.target.value },
              }))
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="ai-speaking-prompt"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Hướng dẫn / Rubric bổ sung cho bài Speaking
          </label>
          <textarea
            id="ai-speaking-prompt"
            rows={5}
            maxLength={2000}
            placeholder="VD: Chú ý âm cuối (final sounds -s/-ed), đánh giá độ tự tin giao tiếp phù hợp học sinh tiểu học..."
            value={draft.aiConfig.speakingPrompt}
            onChange={(e) =>
              onUpdate((prev) => ({
                ...prev,
                aiConfig: { ...prev.aiConfig, speakingPrompt: e.target.value },
              }))
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:bg-white"
          />
        </div>
      </div>
    </div>
  )
}
