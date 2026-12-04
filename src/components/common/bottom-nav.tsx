'use client'

import { ChevronDown } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { SupportInfoDialog } from '@/components/common/support-info-dialog'
import { ROUTES } from '@/constants'
import { safeExternalUrl, toTelHref } from '@/lib/site-config'
import { cn } from '@/lib/utils'
import { useSiteConfig } from '@/providers/site-config-provider'
import { localizePlanet, type Planet } from '@/schemas/planet'

const BOTTOM_NAV_KEY_BY_ICON: Record<string, string> = {
  'level-filter.337790ac.webp': 'allLevels',
  'map.30295c2a.webp': 'placementTest',
  'icon_target.87047c90.webp': 'notebook',
  'icon_trophy.32089636.webp': 'activate',
  'ic-challenge.9b2229cb.webp': 'challenge',
  'icon_bag.b6e8d7e3.webp': 'inviteFriends',
}

type BottomNavTextKey =
  | 'allLevelsLine1'
  | 'allLevelsLine2'
  | 'placementLine1'
  | 'placementLine2'
  | 'notebookLine1'
  | 'badgeNew'
  | 'vocabLine1'
  | 'vocabLine2'
  | 'challengeLine1'
  | 'challengeLine2'
  | 'rankingLine1'
  | 'rankingLine2'

interface NavItemData {
  id: string
  href: string
  line1Key: BottomNavTextKey
  line2Key?: BottomNavTextKey
  icon: string
  dropdown?: boolean
  badgeKey?: BottomNavTextKey
  notification?: boolean
  palette: {
    bg: string
    border: string
    text: string
    shadow: string
    activeBorder: string
  }
  hideOnMobile?: boolean
  hideOnTablet?: boolean
}

const NAV_ITEMS_LEFT: NavItemData[] = [
  {
    id: 'allLevels',
    href: '/',
    line1Key: 'allLevelsLine1',
    line2Key: 'allLevelsLine2',
    icon: 'level-filter.337790ac.webp',
    dropdown: true,
    palette: {
      bg: 'bg-gradient-to-b from-[#fffef7] via-[#fffbeb] to-[#fef3c7]',
      border: 'border-t-white border-x-[#fde68a]/80 border-b-[#d97706]',
      text: 'text-[#92400e]',
      shadow: 'shadow-[0_2px_6px_rgba(217,119,6,0.16)]',
      activeBorder: 'ring-2 ring-amber-400',
    },
  },
  {
    id: 'placement',
    href: '/placement-test',
    line1Key: 'placementLine1',
    line2Key: 'placementLine2',
    icon: 'map.30295c2a.webp',
    hideOnTablet: true,
    palette: {
      bg: 'bg-gradient-to-b from-[#fff1f2] via-[#ffe4e6] to-[#fecdd3]',
      border: 'border-t-white border-x-[#fecdd3]/80 border-b-[#e11d48]',
      text: 'text-[#be123c]',
      shadow: 'shadow-[0_2px_6px_rgba(225,29,72,0.16)]',
      activeBorder: 'ring-2 ring-rose-400',
    },
  },
  {
    id: 'notebook',
    href: '/notebook',
    line1Key: 'notebookLine1',
    icon: 'icon_target.87047c90.webp',
    badgeKey: 'badgeNew',
    hideOnMobile: true,
    palette: {
      bg: 'bg-gradient-to-b from-[#f0fdf4] via-[#dcfce7] to-[#bbf7d0]',
      border: 'border-t-white border-x-[#bbf7d0]/80 border-b-[#059669]',
      text: 'text-[#065f46]',
      shadow: 'shadow-[0_2px_6px_rgba(5,150,105,0.16)]',
      activeBorder: 'ring-2 ring-emerald-400',
    },
  },
]

const NAV_ITEMS_RIGHT: NavItemData[] = [
  {
    id: 'vocab',
    href: ROUTES.VOCAB,
    line1Key: 'vocabLine1',
    line2Key: 'vocabLine2',
    icon: 'icon_bag.b6e8d7e3.webp',
    hideOnMobile: true,
    palette: {
      bg: 'bg-gradient-to-b from-[#fffbf5] via-[#fef7ee] to-[#ffedd5]',
      border: 'border-t-white border-x-[#fed7aa]/80 border-b-[#ea580c]',
      text: 'text-[#9a3412]',
      shadow: 'shadow-[0_2px_6px_rgba(234,88,12,0.16)]',
      activeBorder: 'ring-2 ring-orange-400',
    },
  },
  {
    id: 'challenge',
    href: ROUTES.CHALLENGES,
    line1Key: 'challengeLine1',
    line2Key: 'challengeLine2',
    icon: 'ic-challenge.9b2229cb.webp',
    hideOnTablet: true,
    palette: {
      bg: 'bg-gradient-to-b from-[#f5f3ff] via-[#ede9fe] to-[#ddd6fe]',
      border: 'border-t-white border-x-[#ddd6fe]/80 border-b-[#7c3aed]',
      text: 'text-[#6d28d9]',
      shadow: 'shadow-[0_2px_6px_rgba(124,58,237,0.16)]',
      activeBorder: 'ring-2 ring-purple-400',
    },
  },
  {
    id: 'ranking',
    href: ROUTES.RANKING,
    line1Key: 'rankingLine1',
    line2Key: 'rankingLine2',
    icon: 'icon_trophy.32089636.webp',
    palette: {
      bg: 'bg-gradient-to-b from-[#f0f9ff] via-[#e0f2fe] to-[#bae6fd]',
      border: 'border-t-white border-x-[#bae6fd]/80 border-b-[#0284c7]',
      text: 'text-[#0369a1]',
      shadow: 'shadow-[0_2px_6px_rgba(2,132,199,0.16)]',
      activeBorder: 'ring-2 ring-sky-400',
    },
  },
]

const navButtonClasses = (item: NavItemData, isActive: boolean) =>
  cn(
    'group relative inline-flex shrink-0 cursor-pointer items-center justify-center select-none',
    'h-8 sm:h-9 md:h-10 lg:h-10.5 xl:h-11',
    'gap-1 sm:gap-1.5 md:gap-2',
    'rounded-xl sm:rounded-full',
    'px-2 sm:px-2.5 md:px-3 lg:px-3.5 xl:px-4',
    'border-x border-t border-b-[2.5px] transition-all duration-200',
    'hover:-translate-y-0.5 hover:shadow-md hover:brightness-[1.03] active:translate-y-[1px] active:border-b active:brightness-95',
    item.palette.bg,
    item.palette.border,
    item.palette.shadow,
    item.palette.text,
    item.hideOnMobile && 'hidden sm:inline-flex',
    item.hideOnTablet && 'hidden xl:inline-flex',
    isActive && item.palette.activeBorder,
  )

const NavButtonInner = ({ item }: { item: NavItemData }) => {
  const { config, resolveAsset } = useSiteConfig()
  const t = useTranslations('BottomNav')
  const line1 = t(item.line1Key)
  const line2 = item.line2Key ? t(item.line2Key) : undefined
  const badgeText = item.badgeKey ? t(item.badgeKey) : undefined
  const iconKey = BOTTOM_NAV_KEY_BY_ICON[item.icon]
  const fallbackIcon = `/clone-assets/media/${item.icon}`
  const iconSrc = iconKey
    ? resolveAsset(
        config.homeAssets.bottomNavIcons[iconKey],
        DEFAULT_SITE_CONFIG_CLIENT.homeAssets.bottomNavIcons[iconKey] ?? fallbackIcon,
        fallbackIcon,
      )
    : fallbackIcon

  return (
    <>
      <div className="pointer-events-none absolute inset-x-2 top-0.5 h-[35%] rounded-full bg-gradient-to-b from-white/60 to-transparent" />

      <div className="relative flex h-4.5 w-4.5 shrink-0 items-center justify-center sm:h-5.5 sm:w-5.5 md:h-6 md:w-6 lg:h-7 lg:w-7">
        <img
          src={iconSrc}
          alt=""
          className="relative z-10 h-full w-full object-contain drop-shadow-[0_1.5px_3px_rgba(0,0,0,0.12)] transition-transform duration-200 group-hover:scale-105"
          onError={(e) => {
            ;(e.target as HTMLImageElement).src =
              'https://api.dicebear.com/7.x/shapes/svg?seed=' + item.id
          }}
        />

        {badgeText && (
          <span className="py-0.2 absolute -top-1 -right-2 z-20 rounded-full border border-white/80 bg-emerald-500 px-1 text-[6px] font-black tracking-wider text-white uppercase shadow-xs sm:-top-1.5 sm:-right-2.5 sm:text-[7px]">
            {badgeText}
          </span>
        )}
      </div>

      <div className="flex items-center gap-0.5">
        <div className="flex flex-col justify-center text-left leading-[1.05] whitespace-nowrap">
          <span className="text-[7.5px] font-black tracking-wide whitespace-nowrap uppercase sm:text-[9px] md:text-[10px] lg:text-[10.5px]">
            {line1}
          </span>
          {line2 && (
            <span className="text-[7.5px] font-black tracking-wide whitespace-nowrap uppercase opacity-95 sm:text-[9px] md:text-[10px] lg:text-[10.5px]">
              {line2}
            </span>
          )}
        </div>
        {item.dropdown && (
          <ChevronDown className="h-2.5 w-2.5 shrink-0 opacity-70 transition-opacity group-hover:opacity-100 sm:h-3 sm:w-3" />
        )}
      </div>
    </>
  )
}

const NavButton = ({
  item,
  pathname,
  planets,
}: {
  item: NavItemData
  pathname: string
  planets: Planet[]
}) => {
  const t = useTranslations('BottomNav')
  const locale = useLocale()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const isActive = pathname === item.href

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  if (item.dropdown) {
    return (
      <div ref={containerRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label={t('allLevelsAria')}
          className={navButtonClasses(item, isActive || open)}
        >
          <NavButtonInner item={item} />
        </button>

        {open && (
          <div
            role="menu"
            className="absolute bottom-full left-0 z-50 mb-3 w-60 rounded-2xl border-2 border-amber-200 bg-white/95 p-2 shadow-2xl backdrop-blur-md"
          >
            <p className="px-2.5 py-1 text-[10px] font-black tracking-wider text-amber-800 uppercase">
              {t('choosePlanetTitle')}
            </p>
            <div className="mt-1 max-h-64 space-y-1 overflow-y-auto">
              {planets.length > 0 ? (
                planets.map((planet) => {
                  const localized = localizePlanet(planet, locale)
                  return (
                    <Link
                      key={planet.slug}
                      href={planet.href}
                      role="menuitem"
                      onClick={() => setOpen(false)}
                      className="flex flex-col rounded-xl px-2.5 py-1.5 transition-colors hover:bg-amber-50"
                    >
                      <span className="font-heading text-xs font-black text-slate-900 uppercase">
                        {localized.name}
                      </span>
                      {localized.description && (
                        <span className="text-[11px] font-medium text-slate-500">
                          {localized.description}
                        </span>
                      )}
                    </Link>
                  )
                })
              ) : (
                <Link
                  href={ROUTES.HOME}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 hover:bg-amber-50"
                >
                  {t('exploreWorlds')}
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }

  const accessibleLabel = item.line2Key ? `${t(item.line1Key)} ${t(item.line2Key)}` : t(item.line1Key)

  return (
    <Link
      href={item.href}
      aria-label={accessibleLabel}
      className={navButtonClasses(item, isActive)}
    >
      <NavButtonInner item={item} />
    </Link>
  )
}

export function BottomNav({ planets = [] }: { planets?: Planet[] }) {
  const pathname = usePathname()
  const router = useRouter()
  const t = useTranslations('BottomNav')
  const { config, resolveAsset } = useSiteConfig()
  const [supportOpen, setSupportOpen] = useState(false)
  const chatIconSrc = resolveAsset(
    config.homeAssets.bottomNavIcons.chat,
    DEFAULT_SITE_CONFIG_CLIENT.homeAssets.bottomNavIcons.chat ?? '',
    '/clone-assets/media/icon-chat.fa14d2f7.webp',
  )
  const callIconSrc = resolveAsset(
    config.homeAssets.bottomNavIcons.call,
    DEFAULT_SITE_CONFIG_CLIENT.homeAssets.bottomNavIcons.call ?? '',
    '/clone-assets/media/icon-call.c4ff351b.webp',
  )
  const mascotSrc = resolveAsset(
    config.globalAssets.mascot,
    DEFAULT_SITE_CONFIG_CLIENT.globalAssets.mascot ?? '',
    '/clone-assets/mascot/mascot_standing_front.webp',
  )
  const brandBadge = config.siteInfo.brandBadge.trim() || 'LUYỆN THI ẢO'
  const mascotAlt = brandBadge === 'LUYỆN THI ẢO' ? 'Luyện Thi Ảo Mascot' : `${brandBadge} Mascot`
  const telHref = toTelHref(config.contact.hotline)
  const zaloHref = safeExternalUrl(config.contact.zaloUrl)

  return (
    <div className="relative z-50 flex w-full justify-center px-2 pb-[max(0.75rem,calc(env(safe-area-inset-bottom)+8px))] select-none sm:px-4 sm:pb-3 md:pb-4">
      <div className="relative flex w-full max-w-fit items-center justify-center">
        {/* Soft Ambient Sky Glow beneath the Dock */}
        <div className="pointer-events-none absolute -inset-x-3 top-2 -bottom-2 -z-20 rounded-full bg-sky-200/25 blur-xl" />

        {/* Premium Floating Game Dock Bar — Mathematically Symmetrical 3-Column Grid */}
        <div
          className={cn(
            'relative grid grid-cols-[1fr_auto_1fr] items-center',
            'h-[52px] sm:h-[62px] md:h-[68px] lg:h-[72px]',
            'px-2 sm:px-3.5 md:px-5 lg:px-5 xl:px-6 2xl:px-7',
            'gap-1.5 sm:gap-2 md:gap-2.5 lg:gap-3',
            'rounded-2xl sm:rounded-3xl lg:rounded-full',
            // Surface & subtle 3D depth
            'bg-gradient-to-b from-white/96 via-[#fcfdff]/94 to-[#edf3ff]/92',
            'backdrop-blur-xl',
            'border-x border-t border-b-[2.5px] border-[#cddbf2]/80 border-white/70 border-white/95',
            'shadow-[0_12px_36px_rgba(28,45,100,0.12),0_2px_8px_rgba(0,0,0,0.03),inset_0_1.5px_1px_rgba(255,255,255,0.95)]',
          )}
        >
          {/* Left Wing: 3 Action Buttons + Chat FAB (Aligned to Center Mascot) */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2.5 md:gap-3 lg:gap-3.5 xl:gap-5 2xl:gap-6">
            {NAV_ITEMS_LEFT.filter((item) => {
              if (item.id === 'placement') return config.features.placement
              if (item.id === 'notebook') return config.features.vocab || config.features.grammar
              return true
            }).map((item) => (
              <NavButton key={item.id} item={item} pathname={pathname} planets={planets} />
            ))}

            {/* Left Companion: Chat FAB */}
            <button
              type="button"
              onClick={() => {
                if (zaloHref) {
                  window.open(zaloHref, '_blank', 'noopener,noreferrer')
                } else {
                  setSupportOpen(true)
                }
              }}
              aria-label={t('chatSupportAria')}
              className={cn(
                'group/chat relative flex h-6.5 w-6.5 shrink-0 cursor-pointer items-center justify-center rounded-full sm:h-7.5 sm:w-7.5 md:h-8.5 md:w-8.5 lg:h-9 lg:w-9',
                'border-x border-t border-b-[2px] border-[#d97706] border-amber-200/80 border-white/90',
                'bg-gradient-to-b from-[#fffbeb] via-[#fef3c7] to-[#fde68a]',
                'shadow-[0_3px_10px_rgba(217,119,6,0.22)]',
                'transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md hover:brightness-105 active:translate-y-[1px]',
              )}
            >
              <div className="pointer-events-none absolute inset-x-1 top-0.5 h-[35%] rounded-full bg-gradient-to-b from-white/70 to-transparent" />
              <img
                src={chatIconSrc}
                alt="Chat"
                className="h-4 w-4 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.15)] transition-transform group-hover/chat:scale-110 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 lg:h-5.5 lg:w-5.5"
              />
            </button>
          </div>

          {/* Center Slot: Elevated Baby Lion Mascot (Guaranteed 50% Horizontal Center) */}
          <div className="flex items-center justify-center px-1 sm:px-1.5">
            <div
              className="group/mascot relative -mt-5 shrink-0 cursor-pointer sm:-mt-7 md:-mt-8 lg:-mt-9"
              onClick={() => router.push('/')}
            >
              {/* Elevated circular cradle / podium disc */}
              <div className="pointer-events-none absolute -inset-1 -z-10 rounded-full border border-white/90 bg-gradient-to-b from-white/90 via-[#f0f5ff]/70 to-[#dce8fd]/80 shadow-[0_6px_20px_rgba(30,58,138,0.12)] sm:-inset-1.5" />

              {/* Lion Character Container */}
              <div className="relative h-14 w-14 transition-transform duration-200 group-hover/mascot:scale-105 group-active/mascot:scale-95 sm:h-18 sm:w-18 md:h-22 md:w-22 lg:h-24 lg:w-24">
                {/* Contact shadow beneath paws */}
                <div className="pointer-events-none absolute bottom-1 left-1/2 -z-0 h-1.5 w-3/4 -translate-x-1/2 rounded-full bg-slate-900/15 blur-[2px] sm:h-2" />

                {/* Baby Lion Mascot */}
                <img
                  src={mascotSrc}
                  alt={mascotAlt}
                  className="relative z-10 h-full w-full object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.2)]"
                  onError={(e) => {
                    ;(e.target as HTMLImageElement).src =
                      '/clone-assets/media/ic-challenge.9b2229cb.webp'
                  }}
                />

                {/* 3D Level Brand Badge */}
                <div
                  className={cn(
                    'absolute -bottom-1.5 left-1/2 z-20 -translate-x-1/2 sm:-bottom-2 md:-bottom-2.5 lg:-bottom-3',
                    'rounded-full px-2 py-0.5 sm:px-2.5 sm:py-0.5 md:px-3 md:py-0.5 lg:px-3.5 lg:py-1',
                    'border border-b-2 border-purple-800 border-x-purple-400 border-t-white',
                    'bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#8b5cf6]',
                    'text-[7.5px] font-black tracking-wider whitespace-nowrap text-white uppercase sm:text-[8.5px] md:text-[9.5px] lg:text-[10.5px]',
                    'shadow-[0_3px_10px_rgba(109,40,217,0.35)]',
                  )}
                >
                  {brandBadge}
                </div>
              </div>
            </div>
          </div>

          {/* Right Wing: Call FAB + 3 Action Buttons (Aligned to Center Mascot) */}
          <div className="flex items-center justify-start gap-1.5 sm:gap-2.5 md:gap-3 lg:gap-3.5 xl:gap-5 2xl:gap-6">
            {/* Right Companion: Call FAB */}
            {telHref ? (
              <a
                href={telHref}
                aria-label={t('hotlineAria')}
                title={`Hotline: ${config.contact.hotline}`}
                className={cn(
                  'group/call relative flex h-6.5 w-6.5 shrink-0 cursor-pointer items-center justify-center rounded-full sm:h-7.5 sm:w-7.5 md:h-8.5 md:w-8.5 lg:h-9 lg:w-9',
                  'border-t border-b-[2px] border-[#0284c7] border-white/90 border-x-sky-200/80',
                  'bg-gradient-to-b from-[#f0f9ff] via-[#e0f2fe] to-[#bae6fd]',
                  'shadow-[0_3px_10px_rgba(2,132,199,0.22)]',
                  'transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md hover:brightness-105 active:translate-y-[1px]',
                )}
              >
                <div className="pointer-events-none absolute inset-x-1 top-0.5 h-[35%] rounded-full bg-gradient-to-b from-white/70 to-transparent" />
                <img
                  src={callIconSrc}
                  alt="Call Hotline"
                  className="h-4 w-4 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.15)] transition-transform group-hover/call:scale-110 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 lg:h-5.5 lg:w-5.5"
                />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setSupportOpen(true)}
                aria-label={t('hotlineAria')}
                className={cn(
                  'group/call relative flex h-6.5 w-6.5 shrink-0 cursor-pointer items-center justify-center rounded-full sm:h-7.5 sm:w-7.5 md:h-8.5 md:w-8.5 lg:h-9 lg:w-9',
                  'border-t border-b-[2px] border-[#0284c7] border-white/90 border-x-sky-200/80',
                  'bg-gradient-to-b from-[#f0f9ff] via-[#e0f2fe] to-[#bae6fd]',
                  'shadow-[0_3px_10px_rgba(2,132,199,0.22)]',
                  'transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md hover:brightness-105 active:translate-y-[1px]',
                )}
              >
                <div className="pointer-events-none absolute inset-x-1 top-0.5 h-[35%] rounded-full bg-gradient-to-b from-white/70 to-transparent" />
                <img
                  src={callIconSrc}
                  alt="Call Hotline"
                  className="h-4 w-4 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.15)] transition-transform group-hover/call:scale-110 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 lg:h-5.5 lg:w-5.5"
                />
              </button>
            )}

            {NAV_ITEMS_RIGHT.filter((item) => {
              if (item.id === 'vocab') return config.features.vocab
              if (item.id === 'challenge') return config.features.challenges
              return true
            }).map((item) => (
              <NavButton key={item.id} item={item} pathname={pathname} planets={planets} />
            ))}
          </div>
        </div>
      </div>
      <SupportInfoDialog open={supportOpen} onOpenChange={setSupportOpen} />
    </div>
  )
}
