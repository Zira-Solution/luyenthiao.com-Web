'use client'

import {
  ChevronDown,
  ChevronRight,
  KeyRound,
  LogOut,
  Phone,
  Shield,
  User as UserIcon,
  X,
} from 'lucide-react'
import { useRouter, usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

import { SupportInfoDialog } from '@/components/common/support-info-dialog'
import { TasksBadge } from '@/components/common/tasks-badge'
import { UnreadBadge } from '@/components/common/unread-badge'
import { ROUTES } from '@/constants'
import { safeExternalUrl, toTelHref } from '@/lib/site-config'
import { resolveSkillStartHref } from '@/lib/skill-nav'
import { cn } from '@/lib/utils'
import { useSiteConfig } from '@/providers/site-config-provider'
import type { User } from '@/types/auth'

interface MobileNavDrawerProps {
  isOpen: boolean
  onClose: () => void
  status: string
  user: (User & { username?: string; fullName?: string }) | null
  onLogin: () => void
  onRegister: () => void
  onLogout: () => void
}

export function MobileNavDrawer({
  isOpen,
  onClose,
  status,
  user,
  onLogin,
  onRegister,
  onLogout,
}: MobileNavDrawerProps) {
  const router = useRouter()
  const pathname = usePathname()
  const t = useTranslations('Drawer')
  const tt = useTranslations('Topbar')
  const tc = useTranslations('Common')

  // Collapsible accordion states
  const [openSection, setOpenSection] = useState<string | null>(null)
  const [supportOpen, setSupportOpen] = useState(false)
  const { config, language, setLanguage } = useSiteConfig()
  const logoSrc = safeExternalUrl(config.globalAssets.logo)
  const telHref = toTelHref(config.contact.hotline)
  const siteTitle = config.siteInfo.siteName.trim() || t('menuTitle')

  // Close on route change or Escape
  useEffect(() => {
    onClose()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const toggleSection = (id: string) => {
    setOpenSection((current) => (current === id ? null : id))
  }

  const navigateTo = (path: string) => {
    onClose()
    router.push(path)
  }

  return (
    <div className="fixed inset-0 z-[100] select-none">
      {/* Backdrop */}
      <div
        className="animate-in fade-in fixed inset-0 bg-slate-900/40 backdrop-blur-xs duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        className={cn(
          'animate-in slide-in-from-right fixed top-0 right-0 bottom-0 z-10 flex w-[85vw] max-w-[340px] flex-col duration-300 ease-out',
          'border-l-2 border-[#8e6fd8]',
          'bg-gradient-to-b from-[#ffffff] via-[#f7f4ff] to-[#ebe4fb]',
          'shadow-[-8px_0_24px_rgba(56,26,108,0.2)]',
          'pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]',
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#e2d8f7] px-4 pb-3">
          <div className="flex min-w-0 items-center gap-2">
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={siteTitle}
                className="h-8 w-8 shrink-0 rounded-lg border border-[#d9ccf5] bg-white object-contain p-0.5"
              />
            ) : null}
            <span className="font-heading truncate text-base font-black tracking-wide text-[#381a6c] uppercase">
              {siteTitle}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('closeMenuAria')}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[#8e6fd8] bg-white text-[#5a379e] shadow-[0_2px_0_#5a379e] transition-transform active:translate-y-[1px]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-4 py-3">
          {/* Section 1: User / Authentication */}
          <div className="rounded-2xl border-2 border-[#8e6fd8] bg-gradient-to-b from-[#baa2f5] via-[#9e80ee] to-[#805dd6] p-2.5 shadow-[0_4px_0_#543394,0_6px_12px_rgba(84,51,148,0.3)]">
            {status === 'authenticated' && user ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2.5 rounded-xl bg-white/95 px-3 py-2">
                  {safeExternalUrl(user.avatar) && (
                    <img
                      src={safeExternalUrl(user.avatar)!}
                      alt={user.fullName || user.username || tc('studentShort')}
                      className="h-9 w-9 shrink-0 rounded-full border border-[#c7b5ec] object-cover"
                    />
                  )}
                  <div className="flex min-w-0 flex-col">
                    <span className="font-heading truncate text-xs font-black text-[#381a6c] uppercase">
                      {user.fullName || user.username || tc('studentShort')}
                    </span>
                    <span className="text-[10px] font-bold text-indigo-500 uppercase">
                      {user.role || tc('student')}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(user.role === 'ADMIN' || user.role === 'TEACHER') && (
                    <button
                      type="button"
                      onClick={() => navigateTo(ROUTES.ADMIN_HOME)}
                      className="col-span-2 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white py-1.5 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-50"
                    >
                      <Shield className="h-3.5 w-3.5 text-blue-700" />
                      <span>{tt('cmsAdmin')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigateTo(ROUTES.ACCOUNT)}
                    className="col-span-2 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white/90 py-1.5 text-xs font-bold text-slate-800 transition-colors hover:bg-white"
                  >
                    <UserIcon className="h-3.5 w-3.5 text-indigo-600" />
                    <span>{tt('accountProfile')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo(ROUTES.ACCOUNT_CHANGE_PASSWORD)}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white/90 py-1.5 text-xs font-bold text-slate-800 transition-colors hover:bg-white"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-indigo-600" />
                    <span>{t('changePasswordShort')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      onLogout()
                    }}
                    className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-rose-50 py-1.5 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-100"
                  >
                    <LogOut className="h-3.5 w-3.5 text-rose-600" />
                    <span>{tt('logout')}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onLogin()
                  }}
                  className="flex h-9 w-full cursor-pointer items-center justify-center rounded-xl border border-b-[2px] border-[#d0bcf6] border-b-[#8f70d8] bg-gradient-to-b from-[#ffffff] via-[#fbf9ff] to-[#ece5fa] shadow-sm transition-transform active:translate-y-[1px]"
                >
                  <span className="font-heading text-xs font-black tracking-wide text-[#432177] uppercase">
                    {tt('login')}
                  </span>
                </button>
                {config.features.allowRegister && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      onRegister()
                    }}
                    className="flex h-9 w-full cursor-pointer items-center justify-center rounded-xl border border-b-[2px] border-[#fed7aa] border-b-[#9a3412] bg-gradient-to-b from-[#ffbe3b] via-[#ff8800] to-[#e65c00] shadow-sm transition-transform active:translate-y-[1px]"
                  >
                    <span className="font-heading text-xs font-black tracking-wide text-white uppercase drop-shadow-[0_1px_1px_rgba(154,52,18,0.8)]">
                      {t('signupFull')}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Section 2: Luyện thi & Kỹ năng */}
          <div className="space-y-1.5">
            <span className="px-1 text-[10px] font-black tracking-wider text-[#63459c] uppercase">
              {t('sectionSkills')}
            </span>

            {/* Thách đấu */}
            {config.features.challenges && (
              <button
                type="button"
                onClick={() => navigateTo(ROUTES.CHALLENGES)}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#d9ccf5] bg-white px-3 py-2 text-left shadow-xs transition-colors hover:bg-[#f6f2ff]"
              >
                <div className="flex items-center gap-2.5">
                  <img
                    src="/assets/topbar/ic_challenge_3d.webp"
                    alt={tt('challenge')}
                    className="h-7 w-7 object-contain"
                  />
                  <span className="font-heading text-xs font-black text-[#381a6c] uppercase">
                    {tt('challenge')}
                  </span>
                </div>
                <ChevronRight className="h-4 w-4 text-[#8e6fd8]" />
              </button>
            )}

            {/* Luyện tập (Orange highlight) */}
            <button
              type="button"
              onClick={() => navigateTo('/')}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#ffe885] bg-gradient-to-r from-[#ffd147]/15 to-[#ff9500]/15 px-3 py-2 text-left shadow-xs transition-colors hover:from-[#ffd147]/25 hover:to-[#ff9500]/25"
            >
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/topbar/ic_potion_3d.webp"
                  alt={tt('practice')}
                  className="h-7 w-7 object-contain"
                />
                <div className="flex items-center gap-1.5">
                  <span className="font-heading text-xs font-black text-[#c2410c] uppercase">
                    {tt('practice')}
                  </span>
                  <span className="py-0.2 rounded-full bg-emerald-500 px-1.5 text-[8px] font-black text-white">
                    {t('newBadge')}
                  </span>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-[#ea580c]" />
            </button>

            {/* Writing (Accordion) */}
            {config.features.writing && (
              <div className="overflow-hidden rounded-xl border border-[#d9ccf5] bg-white shadow-xs">
                <button
                  type="button"
                  onClick={() => toggleSection('writing')}
                  className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/assets/topbar/ic_writing_3d.webp"
                      alt={tt('writing')}
                      className="h-7 w-7 object-contain"
                    />
                    <span className="font-heading text-xs font-black text-[#381a6c] uppercase">
                      {tt('writing')}
                    </span>
                  </div>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 text-[#8e6fd8] transition-transform duration-200',
                      openSection === 'writing' && 'rotate-180',
                    )}
                  />
                </button>
                {openSection === 'writing' && (
                  <div className="space-y-1 border-t border-[#f0ebfc] bg-[#faf8ff] p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        void resolveSkillStartHref('writing').then(navigateTo)
                      }}
                      className="flex w-full cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold text-[#381a6c] transition-colors hover:bg-purple-100/60"
                    >
                      {tt('practiceWriting')}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo(ROUTES.WRITE)}
                      className="flex w-full cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold text-[#381a6c] transition-colors hover:bg-purple-100/60"
                    >
                      {tt('writingExams')}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Speaking (Accordion) */}
            {config.features.speaking && (
              <div className="overflow-hidden rounded-xl border border-[#d9ccf5] bg-white shadow-xs">
                <button
                  type="button"
                  onClick={() => toggleSection('speaking')}
                  className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/assets/topbar/ic_speaking_3d.webp"
                      alt={tt('speaking')}
                      className="h-7 w-7 object-contain"
                    />
                    <span className="font-heading text-xs font-black text-[#381a6c] uppercase">
                      {tt('speaking')}
                    </span>
                  </div>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 text-[#8e6fd8] transition-transform duration-200',
                      openSection === 'speaking' && 'rotate-180',
                    )}
                  />
                </button>
                {openSection === 'speaking' && (
                  <div className="space-y-1 border-t border-[#f0ebfc] bg-[#faf8ff] p-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        void resolveSkillStartHref('speaking').then(navigateTo)
                      }}
                      className="flex w-full cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold text-[#381a6c] transition-colors hover:bg-purple-100/60"
                    >
                      {tt('practiceSpeaking')}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo(ROUTES.SPEAKING)}
                      className="flex w-full cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold text-[#381a6c] transition-colors hover:bg-purple-100/60"
                    >
                      {tt('speakingExams')}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Vocabulary (Accordion) */}
            {(config.features.vocab || config.features.grammar) && (
              <div className="overflow-hidden rounded-xl border border-[#d9ccf5] bg-white shadow-xs">
                <button
                  type="button"
                  onClick={() => toggleSection('vocab')}
                  className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/assets/topbar/ic_vocab_3d.webp"
                      alt={tt('vocabulary')}
                      className="h-7 w-7 object-contain"
                    />
                    <span className="font-heading text-xs font-black text-[#381a6c] uppercase">
                      {tt('vocabulary')}
                    </span>
                  </div>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 text-[#8e6fd8] transition-transform duration-200',
                      openSection === 'vocab' && 'rotate-180',
                    )}
                  />
                </button>
                {openSection === 'vocab' && (
                  <div className="space-y-1 border-t border-[#f0ebfc] bg-[#faf8ff] p-1.5">
                    <button
                      type="button"
                      onClick={() => navigateTo('/notebook')}
                      className="flex w-full cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold text-[#381a6c] transition-colors hover:bg-purple-100/60"
                    >
                      {tt('notebook')}
                    </button>
                    {config.features.vocab && (
                      <button
                        type="button"
                        onClick={() => navigateTo(ROUTES.VOCAB)}
                        className="flex w-full cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold text-[#381a6c] transition-colors hover:bg-purple-100/60"
                      >
                        {tt('vocabBank')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section 3: Hoạt động & Bảng vàng */}
          <div className="space-y-1.5">
            <span className="px-1 text-[10px] font-black tracking-wider text-[#63459c] uppercase">
              {t('sectionActivities')}
            </span>

            {/* Xếp hạng */}
            <button
              type="button"
              onClick={() => navigateTo('/ranking')}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#d9ccf5] bg-white px-3 py-2 text-left shadow-xs transition-colors hover:bg-[#f6f2ff]"
            >
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/topbar/ic_trophy_3d.webp"
                  alt={tt('ranking')}
                  className="h-7 w-7 object-contain"
                />
                <span className="font-heading text-xs font-black text-[#381a6c] uppercase">
                  {tt('ranking')}
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-[#8e6fd8]" />
            </button>

            {/* Lịch sử */}
            <button
              type="button"
              onClick={() => navigateTo('/history')}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#d9ccf5] bg-white px-3 py-2 text-left shadow-xs transition-colors hover:bg-[#f6f2ff]"
            >
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/topbar/ic_book_3d.webp"
                  alt={tt('history')}
                  className="h-7 w-7 object-contain"
                />
                <span className="font-heading text-xs font-black text-[#381a6c] uppercase">
                  {tt('history')}
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-[#8e6fd8]" />
            </button>

            {/* Trường của tôi */}
            <button
              type="button"
              onClick={() => navigateTo('/school-ranking')}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#d9ccf5] bg-white px-3 py-2 text-left shadow-xs transition-colors hover:bg-[#f6f2ff]"
            >
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/topbar/ic_school_3d.webp"
                  alt={tt('mySchool')}
                  className="h-7 w-7 object-contain"
                />
                <span className="font-heading text-xs font-black text-[#381a6c] uppercase">
                  {tt('mySchool')}
                </span>
              </div>
              <ChevronRight className="h-4 w-4 text-[#8e6fd8]" />
            </button>

            {/* Nhiệm vụ */}
            <button
              type="button"
              onClick={() => navigateTo('/tasks')}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#d9ccf5] bg-white px-3 py-2 text-left shadow-xs transition-colors hover:bg-[#f6f2ff]"
            >
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/topbar/ic_task_3d.webp"
                  alt={tt('tasks')}
                  className="h-7 w-7 object-contain"
                />
                <span className="font-heading text-xs font-black text-[#381a6c] uppercase">
                  {tt('tasks')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <TasksBadge variant="inline" />
                <ChevronRight className="h-4 w-4 text-[#8e6fd8]" />
              </div>
            </button>

            {/* Thông báo */}
            <button
              type="button"
              onClick={() => navigateTo('/notifications')}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#d9ccf5] bg-white px-3 py-2 text-left shadow-xs transition-colors hover:bg-[#f6f2ff]"
            >
              <div className="flex items-center gap-2.5">
                <img
                  src="/assets/topbar/ic_bell_3d.webp"
                  alt={tt('notifications')}
                  className="h-7 w-7 object-contain"
                />
                <span className="font-heading text-xs font-black text-[#381a6c] uppercase">
                  {tt('notifications')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <UnreadBadge variant="inline" />
                <ChevronRight className="h-4 w-4 text-[#8e6fd8]" />
              </div>
            </button>
          </div>

          {/* Language Switcher for Mobile / Tablet */}
          {config.languages.length > 1 && (
            <div className="flex items-center justify-between rounded-2xl border border-[#d9ccf5] bg-white/90 px-3 py-2.5 shadow-xs">
              <span className="text-[10px] font-black tracking-wider text-[#63459c] uppercase">
                {t('languageTitle')}
              </span>
              <div
                className="flex items-center rounded-full border border-[#c7b5ec] bg-[#f7f4ff] p-0.5"
                role="group"
                aria-label={tc('languageLabel')}
              >
                {config.languages.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setLanguage(item.code)
                      router.refresh?.()
                    }}
                    aria-pressed={language === item.code}
                    className={cn(
                      'cursor-pointer rounded-full px-2.5 py-1 text-[10px] font-black uppercase transition-colors',
                      language === item.code
                        ? 'bg-[#6d28d9] text-white'
                        : 'text-[#432177] hover:bg-purple-100',
                    )}
                  >
                    {item.code}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Section 4: Contact & Support */}
          <div className="space-y-2 rounded-2xl border border-[#d9ccf5] bg-white/90 p-3 text-xs text-[#381a6c] shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black tracking-wider text-[#63459c] uppercase">
                {t('supportContactTitle')}
              </span>
              <button
                type="button"
                onClick={() => setSupportOpen(true)}
                className="cursor-pointer font-bold text-[#6d28d9] underline underline-offset-2 hover:text-[#5b21b6]"
              >
                {t('supportInfoButton')}
              </button>
            </div>
            {telHref && config.contact.hotline.trim() && (
              <a
                href={telHref}
                className="flex items-center gap-2 font-extrabold text-[#1e3a8a] hover:underline"
              >
                <Phone className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                <span>{config.contact.hotline.trim()}</span>
              </a>
            )}
            {config.contact.email.trim() && (
              <p className="truncate font-medium text-slate-600">{config.contact.email.trim()}</p>
            )}
            {config.siteInfo.copyright.trim() && (
              <p className="text-[10px] text-slate-500">{config.siteInfo.copyright.trim()}</p>
            )}
          </div>
        </div>
      </aside>
      <SupportInfoDialog open={supportOpen} onOpenChange={setSupportOpen} />
    </div>
  )
}
