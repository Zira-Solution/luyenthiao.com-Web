'use client'

import { ChevronDown, KeyRound, LogOut, Menu, Shield, User } from 'lucide-react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useState, useRef, useEffect } from 'react'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { MobileNavDrawer } from '@/components/common/mobile-nav-drawer'
import { NavCoinCard, NavRankCard } from '@/components/common/nav-rank-stats'
import { TasksBadge } from '@/components/common/tasks-badge'
import { UnreadBadge } from '@/components/common/unread-badge'
import { ROUTES } from '@/constants'
import { useLogout } from '@/hooks'
import { safeExternalUrl } from '@/lib/site-config'
import { resolveSkillStartHref } from '@/lib/skill-nav'
import { cn } from '@/lib/utils'
import { useSiteConfig } from '@/providers/site-config-provider'
import { useAuthStore } from '@/store/auth-store'

interface GameNavButtonProps {
  label: string
  iconSrc: string
  iconAlt: string
  hasDropdown?: boolean
  isOrange?: boolean
  hasNewRibbon?: boolean
  onClick?: () => void
  active?: boolean
  badge?: React.ReactNode
  dropdownContent?: React.ReactNode
  isDropdownOpen?: boolean
  onToggleDropdown?: () => void
}

/**
 * 3D Game Squircle Button
 * Pixel-accurate recreation matching the approved reference:
 * - Rounded-square game UI button
 * - Thick lavender-purple frame (or warm amber for Luyện tập)
 * - Multiple visible layers creating a 3D extruded appearance
 * - Clearly visible darker purple bottom extrusion
 * - Soft contact shadows beneath each button
 * - Centered 3D icon overflowing above the top edge
 */
function GameNavButton({
  label,
  iconSrc,
  iconAlt,
  hasDropdown = false,
  isOrange = false,
  hasNewRibbon = false,
  onClick,
  active = false,
  badge,
  dropdownContent,
  isDropdownOpen = false,
  onToggleDropdown,
}: GameNavButtonProps) {
  const handleClick = (e: React.MouseEvent) => {
    if (hasDropdown && onToggleDropdown) {
      e.stopPropagation()
      onToggleDropdown()
    } else if (onClick) {
      onClick()
    }
  }

  return (
    <div className="relative shrink-0 select-none">
      <button
        type="button"
        onClick={handleClick}
        aria-label={label}
        className={cn(
          'group relative flex cursor-pointer flex-col items-center justify-end transition-all duration-200 select-none',
          // Squircle base width that gently expands when localized labels exceed 1 word
          'h-[54px] w-auto min-w-[56px] xl:h-[58px] xl:min-w-[56px] 2xl:h-[68px] 2xl:min-w-[68px]',
          'rounded-[13px] xl:rounded-[15px] 2xl:rounded-[18px]',
          'px-1.5 pb-1 xl:px-1.5 xl:pb-1.5 2xl:px-2.5 2xl:pb-2',
          isOrange
            ? [
                // Golden-orange 3D squircle button (Luyện tập)
                'bg-gradient-to-b from-[#ffd147] via-[#ff9500] to-[#f06700]',
                'border-[2px] border-[#ffe885] sm:border-[2.5px]',
                'shadow-[0_4px_0_#9a3412,0_7px_12px_rgba(154,52,18,0.4),inset_0_2px_3px_rgba(255,255,255,0.85),inset_0_-2px_4px_rgba(180,50,0,0.5)]',
                'hover:-translate-y-1 hover:shadow-[0_5px_0_#9a3412,0_9px_16px_rgba(154,52,18,0.48)] hover:brightness-105',
                'active:translate-y-[2px] active:shadow-[0_2px_0_#9a3412,0_4px_8px_rgba(154,52,18,0.3)]',
              ]
            : [
                // Soft lavender-purple 3D squircle button
                'bg-gradient-to-b from-[#ffffff] via-[#f7f4ff] to-[#ebe4fb]',
                'border-[2px] border-[#8e6fd8] sm:border-[2.5px]',
                'shadow-[0_4px_0_#5a379e,0_7px_12px_rgba(90,55,158,0.32),inset_0_2px_2px_rgba(255,255,255,0.95),inset_0_-2px_3px_rgba(142,111,216,0.22)]',
                'hover:-translate-y-1 hover:shadow-[0_5px_0_#5a379e,0_9px_16px_rgba(90,55,158,0.38)] hover:brightness-105',
                'active:translate-y-[2px] active:shadow-[0_2px_0_#5a379e,0_4px_8px_rgba(90,55,158,0.25)]',
                active &&
                  'bg-gradient-to-b from-[#f3edff] via-[#e8defe] to-[#ddd0f8] shadow-[0_3px_0_#5a379e,inset_0_2px_4px_rgba(90,55,158,0.2)]',
              ],
        )}
      >
        {/* NEW Green Ribbon (For Luyện tập) */}
        {hasNewRibbon && (
          <div className="pointer-events-none absolute -top-1 -left-1 z-20 h-7 w-7 overflow-hidden sm:h-8 sm:w-8 md:h-9 md:w-9">
            <div className="font-heading absolute top-1 -left-3.5 w-13 -rotate-45 border-t border-emerald-200 bg-gradient-to-b from-[#34d399] to-[#059669] py-0.5 text-center text-[5.5px] font-black tracking-tighter text-white uppercase shadow-[0_1.5px_3px_rgba(0,0,0,0.25)] sm:text-[6.5px]">
              NEW
            </div>
          </div>
        )}

        {/* 3D Prominent Icon protruding above top edge matching Image 2 (~70% width, ~12% top pop-out) */}
        <div className="pointer-events-none absolute inset-x-0 -top-1.5 flex items-center justify-center transition-transform duration-200 group-hover:scale-105 sm:-top-2 md:-top-2 lg:-top-2.5 xl:-top-2.5 2xl:-top-3">
          <img
            src={iconSrc}
            alt={iconAlt}
            className={cn(
              'max-w-none object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.22)]',
              // Sized precisely at ~68-70% of squircle card dimensions
              isOrange
                ? 'h-[40px] w-[40px] xl:h-[42px] xl:w-[42px] 2xl:h-[48px] 2xl:w-[48px]'
                : 'h-[38px] w-[38px] xl:h-[40px] xl:w-[40px] 2xl:h-[46px] 2xl:w-[46px]',
            )}
            loading="eager"
          />
        </div>

        {/* Bottom Text Label */}
        <div className="flex w-full items-center justify-center gap-0.5 px-0.5">
          <span
            className={cn(
              'font-heading leading-none font-black tracking-tight whitespace-nowrap uppercase',
              'text-[7.5px] xl:text-[8px] 2xl:text-[9.5px]',
              'text-[#381a6c] drop-shadow-[0_0.5px_0_rgba(255,255,255,0.8)]',
            )}
          >
            {label}
          </span>
          {hasDropdown && (
            <span className="ml-0.5 text-[5px] font-black text-[#5a379e] opacity-80 sm:text-[6px]">
              ▼
            </span>
          )}
        </div>

        {/* Notification Badge */}
        {badge && <div className="absolute -top-1.5 -right-1.5 z-20">{badge}</div>}
      </button>

      {/* Dropdown Menu Popover */}
      {hasDropdown && isDropdownOpen && dropdownContent && (
        <div className="animate-in fade-in zoom-in-95 absolute top-[calc(100%+8px)] left-1/2 z-50 min-w-[140px] -translate-x-1/2 overflow-hidden rounded-2xl border-2 border-[#8e6fd8] bg-white/95 p-1.5 shadow-[0_10px_25px_rgba(90,55,158,0.25)] backdrop-blur-md duration-150">
          {dropdownContent}
        </div>
      )}
    </div>
  )
}

/**
 * Center Authentication 3D Panel
 * Stacked ĐĂNG NHẬP & ĐĂNG KÝ buttons inside a taller lavender 3D container,
 * or authenticated user info when signed in.
 */
interface NavUser {
  role?: string
  fullName?: string
  username?: string
  avatar?: string
}

function CenterAuthPanel({
  status,
  user,
  allowRegister,
  onLogin,
  onRegister,
  onLogout,
}: {
  status: string
  user: NavUser | null
  allowRegister: boolean
  onLogin: () => void
  onRegister: () => void
  onLogout: () => void
}) {
  const router = useRouter()
  const t = useTranslations('Topbar')
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // If user is authenticated, render the user profile state inside the matching container
  if (status === 'authenticated' && user) {
    const displayName = user.fullName || user.username || user.role
    const avatarSrc = safeExternalUrl(user.avatar)
    return (
      <div
        ref={menuRef}
        className={cn(
          'relative flex shrink-0 items-center justify-center select-none',
          'h-[56px] w-[114px] xl:h-[60px] xl:w-[126px] 2xl:h-[70px] 2xl:w-[150px]',
          'rounded-[13px] sm:rounded-[15px] md:rounded-[17px] lg:rounded-[19px] 2xl:rounded-[20px]',
          'border-[2px] border-[#8e6fd8] sm:border-[2.5px]',
          'bg-gradient-to-b from-[#baa2f5] via-[#9e80ee] to-[#805dd6]',
          'shadow-[0_4px_0_#543394,0_7px_14px_rgba(84,51,148,0.35),inset_0_2px_3px_rgba(255,255,255,0.7)]',
          'p-1 sm:p-1.5',
        )}
      >
        <button
          type="button"
          onClick={() => setUserMenuOpen((prev) => !prev)}
          className="flex h-full w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/90 px-2 py-1 shadow-xs transition-transform hover:scale-[1.02] active:scale-95"
        >
          {avatarSrc && (
            <img
              src={avatarSrc}
              alt={displayName}
              className="h-6 w-6 shrink-0 rounded-full border border-[#c7b5ec] object-cover xl:h-7 xl:w-7"
            />
          )}
          <div className="flex min-w-0 flex-col items-center">
            <div className="flex max-w-full items-center gap-0.5">
              <span className="font-heading truncate text-[9px] font-black text-[#381a6c] uppercase sm:text-[10px]">
                {displayName}
              </span>
              <ChevronDown className="h-3 w-3 shrink-0 text-[#5a379e]" />
            </div>
            <span className="text-[7px] font-bold text-indigo-500 uppercase sm:text-[8px]">
              {user.role}
            </span>
          </div>
        </button>

        {userMenuOpen && (
          <div className="animate-in fade-in zoom-in-95 absolute top-[calc(100%+8px)] left-1/2 z-50 min-w-[150px] -translate-x-1/2 overflow-hidden rounded-2xl border-2 border-[#8e6fd8] bg-white/95 p-1 shadow-xl backdrop-blur-xl duration-150">
            {(user.role === 'ADMIN' || user.role === 'TEACHER') && (
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false)
                  router.push(ROUTES.ADMIN_HOME)
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-bold text-blue-700 transition-colors hover:bg-blue-50"
              >
                <Shield className="h-3.5 w-3.5 text-blue-700" />
                <span>{t('cmsAdmin')}</span>
              </button>
            )}
            <button
              onClick={() => {
                setUserMenuOpen(false)
                router.push(ROUTES.ACCOUNT)
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-bold text-slate-800 transition-colors hover:bg-indigo-50"
            >
              <User className="h-3.5 w-3.5 text-indigo-600" />
              <span>{t('accountProfile')}</span>
            </button>
            <button
              onClick={() => {
                setUserMenuOpen(false)
                router.push(ROUTES.ACCOUNT_CHANGE_PASSWORD)
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-bold text-slate-800 transition-colors hover:bg-indigo-50"
            >
              <KeyRound className="h-3.5 w-3.5 text-indigo-600" />
              <span>{t('changePassword')}</span>
            </button>
            <button
              onClick={() => {
                setUserMenuOpen(false)
                onLogout()
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-1.5 text-left text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50"
            >
              <LogOut className="h-3.5 w-3.5 text-rose-600" />
              <span>{t('logout')}</span>
            </button>
          </div>
        )}
      </div>
    )
  }

  // Unauthenticated: Exact stacked ĐĂNG NHẬP + ĐĂNG KÝ game container
  return (
    <div
      className={cn(
        'relative flex shrink-0 flex-col items-center justify-center select-none',
        'h-[56px] w-[114px] xl:h-[60px] xl:w-[126px] 2xl:h-[70px] 2xl:w-[150px]',
        'rounded-[13px] sm:rounded-[15px] md:rounded-[17px] lg:rounded-[19px] 2xl:rounded-[20px]',
        'border-[2px] border-[#8e6fd8] sm:border-[2.5px]',
        'bg-gradient-to-b from-[#baa2f5] via-[#9e80ee] to-[#805dd6]',
        'shadow-[0_4px_0_#543394,0_7px_14px_rgba(84,51,148,0.35),inset_0_2px_3px_rgba(255,255,255,0.7)]',
        'gap-0.5 p-1 sm:gap-1 sm:p-1.5',
      )}
    >
      {/* Top Button: ĐĂNG NHẬP */}
      <button
        type="button"
        onClick={onLogin}
        aria-label={t('login')}
        className={cn(
          'relative flex w-full cursor-pointer items-center justify-center transition-all duration-150 select-none',
          'h-[21px] sm:h-[23px] md:h-[25px]',
          'rounded-full',
          'border border-b-[2px] border-[#d0bcf6] border-b-[#8f70d8]',
          'bg-gradient-to-b from-[#ffffff] via-[#fbf9ff] to-[#ece5fa]',
          'shadow-[0_1.5px_3px_rgba(0,0,0,0.12)]',
          'hover:brightness-105 active:translate-y-[1px] active:border-b',
        )}
      >
        <span className="font-heading text-[8px] font-black tracking-wide text-[#432177] uppercase sm:text-[9px] md:text-[9.5px]">
          {t('login')}
        </span>
      </button>

      {/* Bottom Button: ĐĂNG KÝ */}
      {allowRegister && (
        <button
          type="button"
          onClick={onRegister}
          aria-label={t('signup')}
          className={cn(
            'relative flex w-full cursor-pointer items-center justify-center transition-all duration-150 select-none',
            'h-[21px] sm:h-[23px] md:h-[25px]',
            'rounded-full',
            'border border-b-[2px] border-[#fed7aa] border-b-[#9a3412]',
            'bg-gradient-to-b from-[#ffbe3b] via-[#ff8800] to-[#e65c00]',
            'shadow-[0_2px_4px_rgba(154,52,18,0.3)]',
            'hover:brightness-105 active:translate-y-[1px] active:border-b',
          )}
        >
          <span className="font-heading text-[8px] font-black tracking-wide text-white uppercase drop-shadow-[0_1px_1px_rgba(154,52,18,0.8)] sm:text-[9px] md:text-[9.5px]">
            {t('signup')}
          </span>
        </button>
      )}
    </div>
  )
}

/**
 * 3D Game Hamburger Button for Mobile / Tablet Viewports
 */
function HamburgerButton({ onClick, hasBadge }: { onClick: () => void; hasBadge?: boolean }) {
  const t = useTranslations('Topbar')
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t('openMenuAria')}
      className={cn(
        'group relative flex shrink-0 cursor-pointer flex-col items-center justify-center transition-all duration-200 select-none',
        'h-[38px] w-[44px] sm:h-[40px] sm:w-[48px] md:h-[44px] md:w-[52px]',
        'rounded-[12px] sm:rounded-[14px] md:rounded-[16px]',
        'bg-gradient-to-b from-[#ffffff] via-[#f7f4ff] to-[#ebe5fb]',
        'border-[2px] border-[#8e6fd8]',
        'shadow-[0_3.5px_0_#5a379e,0_5px_8px_rgba(90,55,158,0.22),inset_0_1.5px_2px_rgba(255,255,255,0.95),inset_0_-1.5px_2px_rgba(142,111,216,0.18)]',
        'hover:-translate-y-0.5 hover:shadow-[0_4.5px_0_#5a379e,0_7px_10px_rgba(90,55,158,0.28)] hover:brightness-105',
        'active:translate-y-[1px] active:shadow-[0_2px_0_#5a379e]',
      )}
    >
      <Menu className="h-4.5 w-4.5 text-[#381a6c] transition-transform duration-200 group-hover:scale-110 sm:h-5 sm:w-5" />
      <span className="font-heading text-[6.5px] font-black tracking-wider text-[#63459c] uppercase sm:text-[7px]">
        {t('menu')}
      </span>
      {hasBadge && (
        <span className="absolute -top-1 -right-1 z-20 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white bg-rose-500 shadow-xs">
          <span className="text-[7px] leading-none font-black text-white">!</span>
        </span>
      )}
    </button>
  )
}

export function Topbar() {
  const router = useRouter()
  const pathname = usePathname()
  const t = useTranslations('Topbar')
  const tc = useTranslations('Common')
  const status = useAuthStore((state) => state.status)
  const user = useAuthStore((state) => state.user)
  const logout = useLogout()
  const { config, language, setLanguage, resolveAsset } = useSiteConfig()
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)

  const iconChallenge = resolveAsset(
    config.homeAssets.topbarIcons.challenge,
    DEFAULT_SITE_CONFIG_CLIENT.homeAssets.topbarIcons.challenge ?? '',
    '/assets/topbar/ic_challenge_3d.webp',
  )
  const iconWriting = resolveAsset(
    config.homeAssets.topbarIcons.writing,
    DEFAULT_SITE_CONFIG_CLIENT.homeAssets.topbarIcons.writing ?? '',
    '/assets/topbar/ic_writing_3d.webp',
  )
  const iconSpeaking = resolveAsset(
    config.homeAssets.topbarIcons.speaking,
    DEFAULT_SITE_CONFIG_CLIENT.homeAssets.topbarIcons.speaking ?? '',
    '/assets/topbar/ic_speaking_3d.webp',
  )
  const iconVocab = resolveAsset(
    config.homeAssets.topbarIcons.vocab,
    DEFAULT_SITE_CONFIG_CLIENT.homeAssets.topbarIcons.vocab ?? '',
    '/assets/topbar/ic_vocab_3d.webp',
  )
  const iconBell = resolveAsset(
    config.homeAssets.topbarIcons.bell,
    DEFAULT_SITE_CONFIG_CLIENT.homeAssets.topbarIcons.bell ?? '',
    '/assets/topbar/ic_bell_3d.webp',
  )
  const logoSrc = safeExternalUrl(config.globalAssets.logo)
  const brandName = config.siteInfo.siteName.trim() || t('homeAria')

  // Dropdown states for Writing, Speaking, Vocabulary
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)

  useEffect(() => {
    function handleGlobalClick() {
      setActiveDropdown(null)
    }
    window.addEventListener('click', handleGlobalClick)
    return () => window.removeEventListener('click', handleGlobalClick)
  }, [])

  const toggleDropdown = (name: string) => {
    setActiveDropdown((current) => (current === name ? null : name))
  }

  // Navigation handlers
  const handleThachDau = () => router.push(ROUTES.CHALLENGES)
  const handlePractice = () => router.push('/')
  const handleWriting = async () => {
    router.push(await resolveSkillStartHref('writing'))
  }
  const handleSpeaking = async () => {
    router.push(await resolveSkillStartHref('speaking'))
  }
  const handleVocabulary = () => router.push('/notebook')
  const handleLogin = () => router.push('/login')
  const handleRegister = () => router.push(ROUTES.SIGNUP)
  const handleRanking = () => router.push('/ranking')
  const handleHistory = () => router.push('/history')
  const handleSchool = () => router.push('/school-ranking')
  const handleTasks = () => router.push('/tasks')
  const handleNotifications = () => router.push('/notifications')

  return (
    <>
      <header className="top-navbar pointer-events-auto absolute top-0 left-0 z-50 box-border w-full overflow-visible px-2 pt-[max(0.375rem,env(safe-area-inset-top))] select-none sm:px-3 sm:pt-2 md:px-4 md:pt-2.5 lg:px-6 xl:px-3 2xl:px-8 2xl:pt-3">
        {/* ================= MOBILE / TABLET COMPACT TOPBAR (< 1280px) ================= */}
        <div className="flex w-full items-center justify-between pt-1 pb-1 xl:hidden">
          {/* Left: LOGO + COIN & HẠNG */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {logoSrc ? (
              <Link
                href={ROUTES.HOME}
                aria-label={brandName}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#8e6fd8] bg-white/95 p-1 shadow-xs sm:h-9 sm:w-9"
              >
                <img src={logoSrc} alt={brandName} className="h-full w-full object-contain" />
              </Link>
            ) : null}
            <NavCoinCard />
            <NavRankCard />
          </div>

          {/* Right: 3D Hamburger Menu Button */}
          <HamburgerButton onClick={() => setIsDrawerOpen(true)} />
        </div>

        {/* ================= DESKTOP FULL-WIDTH TOPBAR (>= 1280px) ================= */}
        <div className="top-navbar-content no-scrollbar hidden w-full items-center justify-between gap-2 overflow-x-auto pt-2 pb-1.5 xl:flex xl:gap-1 2xl:gap-5 2xl:pt-3.5">
          {/* ================= LEFT GROUP (LOGO + 5 BUTTONS) ================= */}
          <div className="flex shrink-0 items-center gap-1.5 xl:gap-1 2xl:gap-2.5">
            {logoSrc ? (
              <Link
                href={ROUTES.HOME}
                aria-label={brandName}
                title={brandName}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#8e6fd8] bg-white/95 p-1.5 shadow-[0_4px_0_#5a379e] transition-transform hover:-translate-y-0.5 active:translate-y-[1px]"
              >
                <img src={logoSrc} alt={brandName} className="h-full w-full object-contain" />
              </Link>
            ) : null}
            {/* 1. THÁCH ĐẤU */}
            {config.features.challenges && (
              <GameNavButton
                label={t('challenge')}
                iconSrc={iconChallenge}
                iconAlt={t('challenge')}
                onClick={handleThachDau}
                active={pathname.startsWith(ROUTES.CHALLENGES)}
              />
            )}

            {/* 2. WRITING ▼ */}
            {config.features.writing && (
              <GameNavButton
                label={t('writing')}
                iconSrc={iconWriting}
                iconAlt={t('writing')}
                hasDropdown
                isDropdownOpen={activeDropdown === 'writing'}
                onToggleDropdown={() => toggleDropdown('writing')}
                active={pathname.startsWith('/write')}
                dropdownContent={
                  <div className="flex flex-col gap-1 p-1">
                    <button
                      type="button"
                      onClick={() => void handleWriting()}
                      className="rounded-xl px-3 py-1.5 text-left text-xs font-bold text-[#381a6c] transition-colors hover:bg-purple-50"
                    >
                      {t('practiceWriting')}
                    </button>
                    <button
                      type="button"
                      onClick={() => router.push(ROUTES.WRITE)}
                      className="rounded-xl px-3 py-1.5 text-left text-xs font-bold text-[#381a6c] transition-colors hover:bg-purple-50"
                    >
                      {t('writingExams')}
                    </button>
                  </div>
                }
              />
            )}

            {/* 3. SPEAKING ▼ */}
            {config.features.speaking && (
              <GameNavButton
                label={t('speaking')}
                iconSrc={iconSpeaking}
                iconAlt={t('speaking')}
                hasDropdown
                isDropdownOpen={activeDropdown === 'speaking'}
                onToggleDropdown={() => toggleDropdown('speaking')}
                active={pathname.startsWith('/speaking')}
                dropdownContent={
                  <div className="flex flex-col gap-1 p-1">
                    <button
                      type="button"
                      onClick={() => void handleSpeaking()}
                      className="rounded-xl px-3 py-1.5 text-left text-xs font-bold text-[#381a6c] transition-colors hover:bg-purple-50"
                    >
                      {t('practiceSpeaking')}
                    </button>
                    <button
                      type="button"
                      onClick={() => router.push(ROUTES.SPEAKING)}
                      className="rounded-xl px-3 py-1.5 text-left text-xs font-bold text-[#381a6c] transition-colors hover:bg-purple-50"
                    >
                      {t('speakingExams')}
                    </button>
                  </div>
                }
              />
            )}

            {/* 4. VOCABULARY ▼ */}
            {(config.features.vocab || config.features.grammar) && (
              <GameNavButton
                label={t('vocabulary')}
                iconSrc={iconVocab}
                iconAlt={t('vocabulary')}
                hasDropdown
                isDropdownOpen={activeDropdown === 'vocab'}
                onToggleDropdown={() => toggleDropdown('vocab')}
                active={pathname === '/notebook' || pathname === '/vocab'}
                dropdownContent={
                  <div className="flex flex-col gap-1 p-1">
                    <button
                      type="button"
                      onClick={handleVocabulary}
                      className="rounded-xl px-3 py-1.5 text-left text-xs font-bold text-[#381a6c] transition-colors hover:bg-purple-50"
                    >
                      {t('notebook')}
                    </button>
                    {config.features.vocab && (
                      <button
                        type="button"
                        onClick={() => router.push(ROUTES.VOCAB)}
                        className="rounded-xl px-3 py-1.5 text-left text-xs font-bold text-[#381a6c] transition-colors hover:bg-purple-50"
                      >
                        {t('vocabBank')}
                      </button>
                    )}
                  </div>
                }
              />
            )}

            {/* 5. LUYỆN TẬP (Orange with NEW Ribbon) */}
            <GameNavButton
              label={t('practice')}
              iconSrc="/assets/topbar/ic_potion_3d.webp"
              iconAlt={t('practice')}
              isOrange
              hasNewRibbon
              onClick={handlePractice}
              active={pathname === '/'}
            />
          </div>

          {/* ================= CENTER GROUP (COIN - AUTH - HẠNG) ================= */}
          <div className="flex shrink-0 -translate-y-1 items-center gap-1.5 sm:-translate-y-1.5 xl:gap-1.5 2xl:gap-3.5">
            {/* 6. COIN Counter */}
            <NavCoinCard />

            {/* 7. Stacked Authentication Panel */}
            <CenterAuthPanel
              status={status}
              user={user}
              allowRegister={config.features.allowRegister}
              onLogin={handleLogin}
              onRegister={handleRegister}
              onLogout={() => logout.mutate(undefined, { onSettled: () => router.push('/') })}
            />

            {/* 8. HẠNG Counter */}
            <NavRankCard />
          </div>

          {/* ================= RIGHT GROUP (5 BUTTONS) ================= */}
          <div className="flex shrink-0 items-center gap-1.5 xl:gap-1 2xl:gap-2.5">
            {/* 9. XẾP HẠNG */}
            <GameNavButton
              label={t('ranking')}
              iconSrc="/assets/topbar/ic_trophy_3d.webp"
              iconAlt={t('ranking')}
              onClick={handleRanking}
              active={pathname === '/ranking'}
            />

            {/* 10. LỊCH SỬ */}
            <GameNavButton
              label={t('history')}
              iconSrc="/assets/topbar/ic_book_3d.webp"
              iconAlt={t('history')}
              onClick={handleHistory}
              active={pathname === '/history'}
            />

            {/* 11. TRƯỜNG CỦA TÔI */}
            <GameNavButton
              label={t('mySchool')}
              iconSrc="/assets/topbar/ic_school_3d.webp"
              iconAlt={t('mySchool')}
              onClick={handleSchool}
              active={pathname === '/school-ranking'}
            />

            {/* 12. NHIỆM VỤ */}
            <GameNavButton
              label={t('tasks')}
              iconSrc="/assets/topbar/ic_task_3d.webp"
              iconAlt={t('tasks')}
              onClick={handleTasks}
              active={pathname === '/tasks'}
              badge={<TasksBadge />}
            />

            {/* 13. THÔNG BÁO */}
            <GameNavButton
              label={t('notifications')}
              iconSrc={iconBell}
              iconAlt={t('notifications')}
              onClick={handleNotifications}
              active={pathname === '/notifications'}
              badge={<UnreadBadge />}
            />

            {config.languages.length > 1 && (
              <div
                className="flex shrink-0 items-center rounded-full border border-[#c7b5ec] bg-white/85 p-0.5 shadow-xs"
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
                      'cursor-pointer rounded-full px-2 py-1 text-[10px] font-black uppercase transition-colors',
                      language === item.code
                        ? 'bg-[#6d28d9] text-white'
                        : 'text-[#432177] hover:bg-purple-100',
                    )}
                  >
                    {item.code}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <MobileNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        status={status}
        user={user}
        onLogin={handleLogin}
        onRegister={handleRegister}
        onLogout={() => logout.mutate(undefined, { onSettled: () => router.push('/') })}
      />
    </>
  )
}
