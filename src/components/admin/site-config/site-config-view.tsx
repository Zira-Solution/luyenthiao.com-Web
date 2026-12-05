'use client'

import { Download, History, Loader2, RotateCcw, Save } from 'lucide-react'
import { useState, type ReactElement } from 'react'

import { BrandSeoPanel, ContactPanel } from './brand-contact-panels'
import {
  AiConfigPanel,
  AnnouncementThemePanel,
  FeaturesMaintenancePanel,
  SiteConfigPreviewCard,
  TextOverridesPanel,
} from './control-center-panels'
import { DEFAULT_SITE_CONFIG_CLIENT } from './site-config-defaults'

import { useAdminFeedback } from '@/components/admin/common/admin-feedback-provider'
import { SnapshotHistoryDialog } from '@/components/admin/common/snapshot-history-dialog'
import { useAdminEditorGuards } from '@/components/admin/common/use-admin-editor-guards'
import { MediaPickerField } from '@/components/admin/media'
import { AdminPageHeader } from '@/components/admin/shell'
import { ROUTES } from '@/constants'
import { useAdminSiteConfig, useSaveAdminSiteConfig } from '@/hooks/admin'
import { getSiteConfigRevalidateWarning } from '@/lib/api/admin/site-config'
import { mergeSiteConfig } from '@/lib/site-config'
import { cn } from '@/lib/utils'
import type { AdminSiteConfig } from '@/schemas/admin-site-config'

type SectionTab =
  | 'featuresMaintenance'
  | 'announcementTheme'
  | 'aiConfig'
  | 'textOverrides'
  | 'brandSeo'
  | 'contact'
  | 'homeAssets'
  | 'globalAssets'
  | 'authAssets'
  | 'mapAssets'
  | 'mapTexts'
  | 'languages'
  | 'speakingAssets'
  | 'writingAssets'
  | 'challengeAssets'
  | 'checkpointAssets'
  | 'json'

const TABS: { id: SectionTab; label: string }[] = [
  { id: 'featuresMaintenance', label: 'Tính năng & Bảo trì' },
  { id: 'announcementTheme', label: 'Banner & Màu sắc' },
  { id: 'aiConfig', label: 'AI Chấm bài' },
  { id: 'textOverrides', label: 'Câu chữ giao diện' },
  { id: 'brandSeo', label: 'Thương hiệu & SEO' },
  { id: 'contact', label: 'Liên hệ & Hỗ trợ' },
  { id: 'homeAssets', label: 'Trang chủ' },
  { id: 'globalAssets', label: 'Toàn hệ thống' },
  { id: 'authAssets', label: 'Đăng nhập' },
  { id: 'mapAssets', label: 'Bản đồ (Ảnh)' },
  { id: 'mapTexts', label: 'Bản đồ (Chữ)' },
  { id: 'languages', label: 'Ngôn ngữ' },
  { id: 'speakingAssets', label: 'Speaking' },
  { id: 'writingAssets', label: 'Writing' },
  { id: 'challengeAssets', label: 'Đấu trường' },
  { id: 'checkpointAssets', label: 'Phòng thi' },
  { id: 'json', label: 'JSON tổng hợp' },
]

export function SiteConfigView(): ReactElement {
  const { data, isLoading, error, refetch } = useAdminSiteConfig()
  const [tab, setTab] = useState<SectionTab>('brandSeo')
  const [revision, setRevision] = useState(0)

  return (
    <SiteConfigEditor
      key={`${data ? 'loaded' : 'empty'}-${revision}`}
      initialConfig={mergeSiteConfig(data)}
      isLoading={isLoading}
      error={error}
      tab={tab}
      onTabChange={setTab}
      onRolledBack={() => {
        void refetch().then(() => setRevision((r) => r + 1))
      }}
    />
  )
}

function SiteConfigEditor({
  initialConfig,
  isLoading,
  error,
  tab,
  onTabChange: setTab,
  onRolledBack,
}: {
  initialConfig: AdminSiteConfig
  isLoading: boolean
  error: unknown
  tab: SectionTab
  onTabChange: (tab: SectionTab) => void
  onRolledBack: () => void
}): ReactElement {
  const saveMutation = useSaveAdminSiteConfig()
  const { notifySuccess, notifyError, notifyWarning, notifyInfo } = useAdminFeedback()

  const [draft, setDraft] = useState<AdminSiteConfig>(initialConfig)
  const [jsonText, setJsonText] = useState(() => JSON.stringify(initialConfig, null, 2))
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(initialConfig, null, 2))
  const [historyOpen, setHistoryOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const dirty = jsonText !== savedJson

  const updateDraft = (updater: (prev: AdminSiteConfig) => AdminSiteConfig) => {
    setDraft((prev) => {
      const next = updater(prev)
      setJsonText(JSON.stringify(next, null, 2))
      return next
    })
  }

  const updateFlatMap = (
    key:
      | 'mapAssets'
      | 'globalAssets'
      | 'authAssets'
      | 'speakingAssets'
      | 'writingAssets'
      | 'challengeAssets'
      | 'checkpointAssets',
    field: string,
    val: string,
  ) => {
    updateDraft((prev) => ({ ...prev, [key]: { ...prev[key], [field]: val } }))
  }

  const handleResetSection = () => {
    if (tab === 'json') {
      setDraft(DEFAULT_SITE_CONFIG_CLIENT)
      setJsonText(JSON.stringify(DEFAULT_SITE_CONFIG_CLIENT, null, 2))
      setNotice('Đã đặt lại toàn bộ cấu hình về mặc định (chưa lưu máy chủ).')
      return
    }
    if (tab === 'featuresMaintenance') {
      updateDraft((prev) => ({
        ...prev,
        features: { ...DEFAULT_SITE_CONFIG_CLIENT.features },
        maintenance: { ...DEFAULT_SITE_CONFIG_CLIENT.maintenance },
      }))
      setNotice('Đã đặt lại Tính năng & Bảo trì về mặc định (chưa lưu máy chủ).')
      return
    }
    if (tab === 'announcementTheme') {
      updateDraft((prev) => ({
        ...prev,
        announcement: { ...DEFAULT_SITE_CONFIG_CLIENT.announcement },
        theme: { ...DEFAULT_SITE_CONFIG_CLIENT.theme },
      }))
      setNotice('Đã đặt lại Banner & Màu sắc về mặc định (chưa lưu máy chủ).')
      return
    }
    if (tab === 'brandSeo') {
      updateDraft((prev) => ({
        ...prev,
        siteInfo: DEFAULT_SITE_CONFIG_CLIENT.siteInfo,
        seo: {
          ...DEFAULT_SITE_CONFIG_CLIENT.seo,
          keywords: [...DEFAULT_SITE_CONFIG_CLIENT.seo.keywords],
        },
        globalAssets: {
          ...prev.globalAssets,
          logo: DEFAULT_SITE_CONFIG_CLIENT.globalAssets.logo ?? '',
          favicon: DEFAULT_SITE_CONFIG_CLIENT.globalAssets.favicon ?? '',
          mascot: DEFAULT_SITE_CONFIG_CLIENT.globalAssets.mascot ?? '',
        },
      }))
      setNotice('Đã đặt lại mục Thương hiệu & SEO về mặc định (chưa lưu máy chủ).')
      return
    }
    updateDraft((prev) => {
      const next = { ...prev, [tab]: DEFAULT_SITE_CONFIG_CLIENT[tab] }
      if (tab === 'languages') {
        next.defaultLanguage = DEFAULT_SITE_CONFIG_CLIENT.defaultLanguage
      }
      return next
    })
    setNotice('Đã đặt lại phần đang chọn về mặc định (chưa lưu máy chủ).')
    notifyInfo('Đã đặt lại mặc định cho mục này', 'Nhấn Lưu cấu hình (Ctrl+S) để áp dụng.')
  }

  const handleDownloadJson = () => {
    const blob = new Blob([jsonText], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'site-config.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleSave = async () => {
    setNotice(null)
    setErrorMsg(null)
    let payload = draft
    if (tab === 'json') {
      try {
        payload = mergeSiteConfig(JSON.parse(jsonText) as Partial<AdminSiteConfig>)
        setDraft(payload)
      } catch {
        setErrorMsg('JSON tổng hợp chưa hợp lệ — vui lòng kiểm tra cú pháp trước khi lưu.')
        return
      }
    }
    try {
      const saved = await saveMutation.mutateAsync(payload)
      const nextSavedJson = JSON.stringify(payload, null, 2)
      setJsonText(nextSavedJson)
      setSavedJson(nextSavedJson)
      const revalidateWarn = getSiteConfigRevalidateWarning(saved)
      const msg = revalidateWarn
        ? `Đã lưu cấu hình lên máy chủ, nhưng làm mới cache SSR chưa thành công (${revalidateWarn}).`
        : 'Đã lưu cấu hình hệ thống lên máy chủ.'
      setNotice(msg)
      if (revalidateWarn) {
        notifyWarning('Đã lưu nhưng cache SSR chậm đồng bộ', revalidateWarn)
      } else {
        notifySuccess('Đã lưu cấu hình hệ thống')
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không lưu được cấu hình.'
      setErrorMsg(msg)
      notifyError('Không lưu được cấu hình', msg)
    }
  }

  useAdminEditorGuards({
    dirty,
    onSave: () => void handleSave(),
    canSave: !saveMutation.isPending,
  })

  const flatAssetSection =
    tab === 'mapAssets' ||
    tab === 'globalAssets' ||
    tab === 'authAssets' ||
    tab === 'speakingAssets' ||
    tab === 'writingAssets' ||
    tab === 'challengeAssets' ||
    tab === 'checkpointAssets'
      ? tab
      : null

  return (
    <>
      <AdminPageHeader
        title="Cấu hình Hệ thống, SEO & Tài nguyên"
        description="Quản lý thương hiệu, logo, favicon, SEO, thông tin liên hệ và các nhóm tài nguyên đồng bộ qua /api/site-config."
        breadcrumbs={[{ label: 'Trang chủ', href: ROUTES.HOME }, { label: 'Cấu hình trang chủ' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {dirty && (
              <span className="text-admin-primary inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium">
                <span className="bg-admin-primary size-1.5 animate-pulse rounded-full" />
                Chưa lưu
              </span>
            )}
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <History className="size-4" aria-hidden="true" />
              Lịch sử
            </button>
            <button
              type="button"
              onClick={handleResetSection}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Mặc định mục này
            </button>
            <button
              type="button"
              disabled={saveMutation.isPending}
              onClick={() => void handleSave()}
              title="Lưu cấu hình (Ctrl+S)"
              className="bg-admin-primary hover:bg-admin-primary-hover inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold text-white shadow-xs disabled:opacity-60"
            >
              {saveMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="size-4" aria-hidden="true" />
              )}
              Lưu cấu hình
              <kbd className="hidden rounded bg-blue-700 px-1.5 py-0.5 text-[10px] font-medium text-blue-50 sm:inline">
                Ctrl+S
              </kbd>
            </button>
          </div>
        }
      />

      {(error || errorMsg) && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {errorMsg ?? (error instanceof Error ? error.message : 'Lỗi tải cấu hình.')}
        </div>
      )}

      {notice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {!isLoading && <SiteConfigPreviewCard draft={draft} />}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 bg-slate-50 px-4 py-3">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                tab === t.id
                  ? 'bg-admin-primary text-white shadow-xs'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Đang tải cấu hình...
          </div>
        ) : (
          <div className="p-5">
            {tab === 'featuresMaintenance' && (
              <FeaturesMaintenancePanel draft={draft} onUpdate={updateDraft} />
            )}

            {tab === 'announcementTheme' && (
              <AnnouncementThemePanel draft={draft} onUpdate={updateDraft} />
            )}

            {tab === 'aiConfig' && <AiConfigPanel draft={draft} onUpdate={updateDraft} />}

            {tab === 'textOverrides' && <TextOverridesPanel draft={draft} onUpdate={updateDraft} />}

            {tab === 'brandSeo' && <BrandSeoPanel draft={draft} onUpdate={updateDraft} />}

            {tab === 'contact' && <ContactPanel draft={draft} onUpdate={updateDraft} />}

            {flatAssetSection && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {Object.entries(draft[flatAssetSection]).map(([field, val]) => (
                  <div key={field} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <p className="mb-2 text-xs font-semibold text-slate-700">{field}</p>
                    <MediaPickerField
                      kind="image"
                      value={val}
                      onChange={(next) => updateFlatMap(flatAssetSection, field, next ?? '')}
                    />
                  </div>
                ))}
              </div>
            )}

            {tab === 'homeAssets' && (
              <div className="space-y-6">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="mb-2 text-xs font-semibold text-slate-700">background</p>
                  <MediaPickerField
                    kind="image"
                    value={draft.homeAssets.background}
                    onChange={(v) =>
                      updateDraft((prev) => ({
                        ...prev,
                        homeAssets: { ...prev.homeAssets, background: v ?? '' },
                      }))
                    }
                  />
                </div>

                <div>
                  <h3 className="mb-2.5 text-sm font-semibold text-slate-800">
                    Icon thanh Topbar (topbarIcons)
                  </h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {Object.entries(draft.homeAssets.topbarIcons).map(([field, val]) => (
                      <div
                        key={field}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                      >
                        <p className="mb-2 text-xs font-semibold text-slate-700">{field}</p>
                        <MediaPickerField
                          kind="image"
                          value={val}
                          onChange={(v) =>
                            updateDraft((prev) => ({
                              ...prev,
                              homeAssets: {
                                ...prev.homeAssets,
                                topbarIcons: { ...prev.homeAssets.topbarIcons, [field]: v ?? '' },
                              },
                            }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="mb-2.5 text-sm font-semibold text-slate-800">
                    Icon thanh dưới (bottomNavIcons)
                  </h3>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {Object.entries(draft.homeAssets.bottomNavIcons).map(([field, val]) => (
                      <div
                        key={field}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                      >
                        <p className="mb-2 text-xs font-semibold text-slate-700">{field}</p>
                        <MediaPickerField
                          kind="image"
                          value={val}
                          onChange={(v) =>
                            updateDraft((prev) => ({
                              ...prev,
                              homeAssets: {
                                ...prev.homeAssets,
                                bottomNavIcons: {
                                  ...prev.homeAssets.bottomNavIcons,
                                  [field]: v ?? '',
                                },
                              },
                            }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'mapTexts' && (
              <div className="space-y-3">
                {Object.entries(draft.mapTexts).map(([key, pair]) => (
                  <div
                    key={key}
                    className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-[140px_1fr_1fr]"
                  >
                    <span className="self-center text-xs font-semibold text-slate-700">{key}</span>
                    <input
                      type="text"
                      value={pair.vi}
                      aria-label={`${key} tiếng Việt`}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          mapTexts: {
                            ...prev.mapTexts,
                            [key]: { ...pair, vi: e.target.value },
                          },
                        }))
                      }
                      placeholder="Tiếng Việt"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-500"
                    />
                    <input
                      type="text"
                      value={pair.en}
                      aria-label={`${key} tiếng Anh`}
                      onChange={(e) =>
                        updateDraft((prev) => ({
                          ...prev,
                          mapTexts: {
                            ...prev.mapTexts,
                            [key]: { ...pair, en: e.target.value },
                          },
                        }))
                      }
                      placeholder="English"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-500"
                    />
                  </div>
                ))}
              </div>
            )}

            {tab === 'languages' && (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="default-lang-select"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Ngôn ngữ mặc định (defaultLanguage)
                  </label>
                  <select
                    id="default-lang-select"
                    value={draft.defaultLanguage}
                    onChange={(e) =>
                      updateDraft((prev) => ({
                        ...prev,
                        defaultLanguage: e.target.value === 'en' ? 'en' : 'vi',
                      }))
                    }
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="vi">Tiếng Việt (vi)</option>
                    <option value="en">English (en)</option>
                  </select>
                </div>

                <div className="space-y-3">
                  {draft.languages.map((lang, idx) => (
                    <div
                      key={lang.code}
                      className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2"
                    >
                      <div>
                        <p className="mb-1 text-xs font-semibold text-slate-700">
                          Nhãn ({lang.code})
                        </p>
                        <input
                          type="text"
                          value={lang.label}
                          onChange={(e) =>
                            updateDraft((prev) => ({
                              ...prev,
                              languages: prev.languages.map((l, i) =>
                                i === idx ? { ...l, label: e.target.value } : l,
                              ),
                            }))
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                        />
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-semibold text-slate-700">Ảnh cờ tùy chọn</p>
                        <MediaPickerField
                          kind="image"
                          value={lang.flagImage ?? ''}
                          onChange={(v) =>
                            updateDraft((prev) => ({
                              ...prev,
                              languages: prev.languages.map((l, i) =>
                                i === idx ? { ...l, flagImage: v ?? '' } : l,
                              ),
                            }))
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'json' && (
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs text-slate-500">
                    Chỉnh sửa trực tiếp JSON cấu hình đầy đủ hoặc tải về để sao lưu.
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                    Tải JSON
                  </button>
                </div>
                <textarea
                  rows={18}
                  value={jsonText}
                  onChange={(e) => setJsonText(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900"
                />
              </div>
            )}
          </div>
        )}
      </div>
      <SnapshotHistoryDialog
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        targetType="siteConfig"
        targetId="dashboard"
        title="Lịch sử phiên bản — Cấu hình Hệ thống"
        onRolledBack={onRolledBack}
      />
    </>
  )
}
