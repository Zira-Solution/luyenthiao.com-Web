'use client'

import { useState, type ReactElement } from 'react'

import { MediaPickerField } from '@/components/admin/media'
import { parseKeywordsInput } from '@/lib/site-config'
import type { AdminSiteConfig } from '@/schemas/admin-site-config'

const INPUT_CLS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 focus:outline-none'

interface PanelProps {
  draft: AdminSiteConfig
  onUpdate: (updater: (prev: AdminSiteConfig) => AdminSiteConfig) => void
}

function TextField({
  id,
  label,
  value,
  placeholder,
  hint,
  onChange,
}: {
  id: string
  label: string
  value: string
  placeholder?: string
  hint?: string
  onChange: (value: string) => void
}): ReactElement {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-slate-700">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT_CLS}
      />
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

export function BrandSeoPanel({ draft, onUpdate }: PanelProps): ReactElement {
  const [keywordsDraft, setKeywordsDraft] = useState<string | null>(null)
  const keywordsText = keywordsDraft ?? draft.seo.keywords.join(', ')

  const setSiteInfo = (field: keyof AdminSiteConfig['siteInfo'], value: string) => {
    onUpdate((prev) => ({
      ...prev,
      siteInfo: { ...prev.siteInfo, [field]: value },
    }))
  }

  const setSeo = <K extends keyof AdminSiteConfig['seo']>(
    field: K,
    value: AdminSiteConfig['seo'][K],
  ) => {
    onUpdate((prev) => ({
      ...prev,
      seo: { ...prev.seo, [field]: value },
    }))
  }

  const setBrandAsset = (key: 'logo' | 'favicon' | 'mascot', value: string) => {
    onUpdate((prev) => ({
      ...prev,
      globalAssets: { ...prev.globalAssets, [key]: value },
    }))
  }

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-800">Nhận diện thương hiệu</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextField
            id="site-info-name"
            label="Tên website / Thương hiệu (siteName)"
            value={draft.siteInfo.siteName}
            placeholder="Ví dụ: Anh Ngữ Sao Mai"
            hint="Hiển thị trên header, menu mobile, OpenGraph và tiêu đề email."
            onChange={(v) => setSiteInfo('siteName', v)}
          />
          <TextField
            id="site-info-badge"
            label="Chữ thương hiệu 3D & Badge (brandBadge)"
            value={draft.siteInfo.brandBadge}
            placeholder="Ví dụ: SAO MAI ENGLISH"
            hint="Hiển thị trên badge giữa thanh dock và màn hình đăng nhập/đăng ký."
            onChange={(v) => setSiteInfo('brandBadge', v)}
          />
          <TextField
            id="site-info-tagline"
            label="Khẩu hiệu / Slogan (tagline)"
            value={draft.siteInfo.tagline}
            placeholder="Ví dụ: Vương Quốc Luyện Thi Tiếng Anh Diệu Kỳ"
            onChange={(v) => setSiteInfo('tagline', v)}
          />
          <TextField
            id="site-info-ai"
            label="Tên AI / Hệ thống chấm bài (aiBrandName)"
            value={draft.siteInfo.aiBrandName}
            placeholder="Ví dụ: Sao Mai AI"
            hint="Hiển thị ở bài thi Speaking, Writing và bảng nhận xét."
            onChange={(v) => setSiteInfo('aiBrandName', v)}
          />
          <TextField
            id="site-info-cms"
            label="Tên trang quản trị (cmsLabel)"
            value={draft.siteInfo.cmsLabel}
            placeholder="Ví dụ: Sao Mai CMS"
            onChange={(v) => setSiteInfo('cmsLabel', v)}
          />
          <TextField
            id="site-info-copyright"
            label="Dòng bản quyền (copyright)"
            value={draft.siteInfo.copyright}
            placeholder="© 2026 TenThuongHieu. All rights reserved."
            onChange={(v) => setSiteInfo('copyright', v)}
          />
        </div>
      </section>

      <section className="space-y-3 border-t border-slate-200 pt-5">
        <h3 className="text-sm font-semibold text-slate-800">
          Logo, Favicon & Ảnh nhận diện (Upload Cloudflare R2)
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-semibold text-slate-700">
              Logo chính (globalAssets.logo)
            </p>
            <MediaPickerField
              kind="image"
              value={draft.globalAssets.logo ?? ''}
              onChange={(v) => setBrandAsset('logo', v ?? '')}
            />
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-semibold text-slate-700">
              Favicon tab trình duyệt (.ico / .png / .webp)
            </p>
            <MediaPickerField
              kind="image"
              value={draft.globalAssets.favicon ?? ''}
              onChange={(v) => setBrandAsset('favicon', v ?? '')}
            />
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-semibold text-slate-700">
              Ảnh chia sẻ liên kết MXH (seo.ogImage)
            </p>
            <MediaPickerField
              kind="image"
              value={draft.seo.ogImage}
              onChange={(v) => setSeo('ogImage', v ?? '')}
            />
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-semibold text-slate-700">
              Linh vật giữa thanh BottomNav (globalAssets.mascot)
            </p>
            <MediaPickerField
              kind="image"
              value={draft.globalAssets.mascot ?? ''}
              onChange={(v) => setBrandAsset('mascot', v ?? '')}
            />
          </div>
        </div>
      </section>

      <section className="space-y-3 border-t border-slate-200 pt-5">
        <h3 className="text-sm font-semibold text-slate-800">Cấu hình SEO & Meta Tags</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextField
            id="seo-default-title"
            label="Tiêu đề mặc định trang chủ (defaultTitle)"
            value={draft.seo.defaultTitle}
            placeholder="Tên website - Luyện thi tiếng Anh trực tuyến"
            onChange={(v) => setSeo('defaultTitle', v)}
          />
          <TextField
            id="seo-title-template"
            label="Mẫu tiêu đề trang con (titleTemplate)"
            value={draft.seo.titleTemplate}
            placeholder="%s | TenThuongHieu"
            hint="Giữ %s làm vị trí tiêu đề từng trang con (ví dụ: %s | Anh Ngữ ABC)."
            onChange={(v) => setSeo('titleTemplate', v)}
          />
        </div>
        <div>
          <label
            htmlFor="seo-description"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Mô tả SEO (meta description)
          </label>
          <textarea
            id="seo-description"
            rows={2}
            value={draft.seo.description}
            onChange={(e) => setSeo('description', e.target.value)}
            placeholder="Mô tả ngắn gọn xuất hiện trên Google và khi chia sẻ link..."
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label
            htmlFor="seo-keywords"
            className="mb-1.5 block text-xs font-semibold text-slate-700"
          >
            Từ khóa SEO (keywords — ngăn cách bởi dấu phẩy)
          </label>
          <input
            id="seo-keywords"
            type="text"
            value={keywordsText}
            onChange={(e) => {
              const raw = e.target.value
              setKeywordsDraft(raw)
              setSeo('keywords', parseKeywordsInput(raw))
            }}
            onBlur={() => setKeywordsDraft(null)}
            placeholder="luyện thi tiếng Anh, cambridge, starters, movers"
            className={INPUT_CLS}
          />
          {draft.seo.keywords.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {draft.seo.keywords.map((kw) => (
                <span
                  key={kw}
                  className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                >
                  {kw}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export function ContactPanel({ draft, onUpdate }: PanelProps): ReactElement {
  const setContact = (field: keyof AdminSiteConfig['contact'], value: string) => {
    onUpdate((prev) => ({
      ...prev,
      contact: { ...prev.contact, [field]: value },
    }))
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-600">
        Thông tin liên hệ được đồng bộ lên nút Gọi/Chat thanh dưới cùng, menu mobile, màn hình đăng
        nhập/đăng ký và hộp thoại Hỗ trợ. Để trống mục không muốn hiển thị.
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextField
          id="contact-hotline"
          label="Số Hotline tư vấn"
          value={draft.contact.hotline}
          placeholder="Ví dụ: 19001234 hoặc 0909 123 456"
          onChange={(v) => setContact('hotline', v)}
        />
        <TextField
          id="contact-zalo"
          label="Liên kết Chat / Zalo OA"
          value={draft.contact.zaloUrl}
          placeholder="https://zalo.me/..."
          onChange={(v) => setContact('zaloUrl', v)}
        />
        <TextField
          id="contact-email"
          label="Email hỗ trợ"
          value={draft.contact.email}
          placeholder="hotro@domain.com"
          onChange={(v) => setContact('email', v)}
        />
        <TextField
          id="contact-facebook"
          label="Link Facebook / Fanpage"
          value={draft.contact.facebookUrl}
          placeholder="https://facebook.com/..."
          onChange={(v) => setContact('facebookUrl', v)}
        />
        <TextField
          id="contact-address"
          label="Địa chỉ đơn vị / Trung tâm"
          value={draft.contact.address}
          placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố"
          onChange={(v) => setContact('address', v)}
        />
        <TextField
          id="contact-hours"
          label="Giờ hỗ trợ"
          value={draft.contact.supportHours}
          placeholder="08:00 - 21:00 (Thứ 2 - Chủ nhật)"
          onChange={(v) => setContact('supportHours', v)}
        />
      </div>
    </div>
  )
}
