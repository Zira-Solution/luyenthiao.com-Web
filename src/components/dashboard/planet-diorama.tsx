'use client'

import { Sparkles } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'

import { EmbedPlanetCanvas, type PlanetEmbedKind } from './embed-planet-canvas'
import { FairyGardenCanvas } from './fairy-garden-canvas'
import { PlanetBanner } from './planet-banner'

import { cn } from '@/lib/utils'
import { localizePlanet, type Planet } from '@/schemas/planet'

interface PlanetDioramaProps {
  planet: Planet
  isActive: boolean
  isVisible: boolean
  onSelect?: () => void
}

/** Canvas box per animated planet, tuned so all of them show at about the same size on screen. */
const EMBED_FRAME: Record<PlanetEmbedKind, string> = {
  music: 'h-[139%] w-[139%] -translate-y-[59%]',
  clock: 'h-[128%] w-[128%] -translate-y-[63%]',
  toy: 'h-[133%] w-[133%] -translate-y-[61%]',
}

/**
 * How far each planet is lowered so its lower edge sits just behind the title. The artworks end at
 * different heights inside their boxes, so each needs its own amount. Fairy Garden needs none.
 */
const PLANET_DROP: Record<PlanetEmbedKind, string> = {
  toy: 'translate-y-[9%] lg:translate-y-[10%]',
  music: 'translate-y-[11%] lg:translate-y-[12%]',
  clock: 'translate-y-[9%] lg:translate-y-[11%]',
}

export function getPlanetLevelBadges(
  planet: Planet,
  t?: (key: string) => string,
): { label: string; bg: string; border: string }[] {
  const slug = planet.slug.toLowerCase()
  if (slug === 'starters' || slug === 'candy') {
    return [{ label: 'Pre A1', bg: 'from-[#fb7185] to-[#f43f5e]', border: 'border-[#be123c]' }]
  }
  if (slug === 'movers') {
    return [{ label: 'A1', bg: 'from-[#38bdf8] to-[#0284c7]', border: 'border-[#0369a1]' }]
  }
  if (slug === 'flyers') {
    return [{ label: 'A2', bg: 'from-[#fb923c] to-[#ea580c]', border: 'border-[#c2410c]' }]
  }
  if (slug === 'toefl_primary') {
    return [
      { label: 'A2', bg: 'from-[#fb923c] to-[#ea580c]', border: 'border-[#c2410c]' },
      { label: 'B1', bg: 'from-[#4ade80] to-[#16a34a]', border: 'border-[#15803d]' },
    ]
  }
  if (slug === 'toefl_junior' || slug === 'time' || slug === 'time_oasis') {
    return [
      { label: 'A2', bg: 'from-[#fb923c] to-[#ea580c]', border: 'border-[#c2410c]' },
      { label: 'B2', bg: 'from-[#a855f7] to-[#7e22ce]', border: 'border-[#6b21a8]' },
    ]
  }
  if (slug === 'ket' || slug === 'frosty') {
    return [{ label: 'A2', bg: 'from-[#38bdf8] to-[#0284c7]', border: 'border-[#0369a1]' }]
  }
  if (slug === 'pet' || slug === 'coral') {
    return [{ label: 'B1', bg: 'from-[#4ade80] to-[#16a34a]', border: 'border-[#15803d]' }]
  }
  if (slug === 'ioe') {
    return [
      {
        label: t ? t('badgePrimarySecondary') : 'Cấp 1 - 2',
        bg: 'from-[#60a5fa] to-[#2563eb]',
        border: 'border-[#1d4ed8]',
      },
    ]
  }
  if (slug === 'arabian' || slug === 'set_primary') {
    return [
      {
        label: t ? t('badgeGrades3to5') : 'Lớp 3 - 5',
        bg: 'from-[#fbbf24] to-[#f59e0b]',
        border: 'border-[#d97706]',
      },
    ]
  }
  if (slug === 'time_kingdom') {
    return []
  }
  if (slug === 'melody' || slug === 'set_junior') {
    return [
      {
        label: t ? t('badgeGrades6to9') : 'Lớp 6 - 9',
        bg: 'from-[#f472b6] to-[#ec4899]',
        border: 'border-[#db2777]',
      },
    ]
  }
  return [{ label: 'A1', bg: 'from-[#fb923c] to-[#ea580c]', border: 'border-[#c2410c]' }]
}

/**
 * PlanetDiorama
 * Multi-dimensional living miniature world:
 * - Layer A: Radiant ambient aura & atmospheric depth halo
 * - Layer B: Floating miniature island core with organic levitation & soft contact shadow
 * - Layer C: Detached floating creature/butterfly with independent 3D wing flapping motion
 * - Layer D: Pearl name banner in the planet's theme colours (title, divider, island name, levels)
 * - Layer E: "KHÁM PHÁ NGAY" emerald capsule CTA button with tactile 3D affordance
 */
export function PlanetDiorama({ planet, isActive, isVisible, onSelect }: PlanetDioramaProps) {
  const t = useTranslations('Dashboard')
  const locale = useLocale()
  const localizedName = localizePlanet(planet, locale).name
  const [isHovered, setIsHovered] = useState(false)
  const [useFallbackImage, setUseFallbackImage] = useState(false)
  const isInteracting = isActive || isHovered
  const isTimeOasis =
    planet.slug === 'toefl_junior' ||
    planet.slug === 'time' ||
    planet.slug === 'time_oasis' ||
    Boolean(planet.image?.includes('time_oasis'))
  const showFairyGarden3D = isTimeOasis && !useFallbackImage
  const isMelody =
    planet.slug === 'melody' ||
    planet.slug === 'set_junior' ||
    Boolean(planet.image?.includes('melody_island'))
  // Only the stock candy artwork is replaced; an image chosen by an admin still wins
  const isStarters =
    (planet.slug === 'starters' || planet.slug === 'candy') && planet.image.includes('planet_candy')
  const embedKind: PlanetEmbedKind | null = isMelody
    ? 'music'
    : planet.slug === 'time_kingdom'
      ? 'clock'
      : isStarters
        ? 'toy'
        : null
  const showEmbed = embedKind !== null && !useFallbackImage
  // Animated canvases carry their own motion, so the CSS float and overlays are switched off
  const isLiveCanvas = isTimeOasis || showEmbed

  return (
    <div
      onClick={onSelect}
      className={cn(
        'short-diorama-scale group relative flex h-full w-full cursor-pointer flex-col items-center justify-center transition-all duration-700 ease-out select-none',
        isActive
          ? 'z-30 scale-[1.25] opacity-100 sm:scale-[1.30] md:scale-[1.34] lg:scale-[1.36]'
          : isVisible
            ? 'z-10 scale-[0.78] opacity-65 hover:opacity-85'
            : 'pointer-events-none scale-60 opacity-0',
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* 1. THEMATIC AURA REMOVED: Planets remain sharp & crisp against clean sky */}

      {/* 2. PLANET CORE & DETACHED FLOATING ELEMENTS CONTAINER */}
      <div
        className={cn(
          'relative flex flex-col items-center justify-center',
          showEmbed ? PLANET_DROP[embedKind] : '',
        )}
      >
        {!showFairyGarden3D && !showEmbed && (
          <>
            {/* Detached Floating Element 1: Playful 3D Wing-Flapping Butterfly */}
            <div
              className={cn(
                'pointer-events-none absolute -top-6 -left-6 z-20 transition-transform duration-700 md:-top-9 md:-left-9',
                isInteracting ? 'translate-y-[-6px]' : '',
              )}
              style={{
                animation: isActive ? 'float-butterfly 6s ease-in-out infinite' : 'none',
              }}
            >
              <div className="relative flex items-center justify-center">
                {/* Soft shadow below butterfly */}
                <div className="absolute -bottom-2 h-1.5 w-4 rounded-full bg-black/15 blur-[2px]" />
                {/* Butterfly SVG with 3D wing flapping */}
                <svg
                  className="h-6 w-6 text-amber-300 drop-shadow-[0_2px_6px_rgba(245,158,11,0.5)] md:h-8 md:w-8"
                  viewBox="0 0 32 32"
                  fill="none"
                  style={{
                    animation: 'wing-flap 0.4s ease-in-out infinite alternate',
                    transformOrigin: 'center center',
                  }}
                >
                  {/* Left Wing */}
                  <path
                    d="M16 16 C12 10, 4 8, 4 14 C4 18, 10 20, 16 17 Z"
                    fill="url(#butterfly-wing-left)"
                    stroke="#d97706"
                    strokeWidth="0.8"
                  />
                  {/* Right Wing */}
                  <path
                    d="M16 16 C20 10, 28 8, 28 14 C28 18, 22 20, 16 17 Z"
                    fill="url(#butterfly-wing-right)"
                    stroke="#d97706"
                    strokeWidth="0.8"
                  />
                  {/* Body */}
                  <ellipse cx="16" cy="16" rx="1.5" ry="5" fill="#78350f" />
                  <defs>
                    <linearGradient id="butterfly-wing-left" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#fef08a" />
                      <stop offset="60%" stopColor="#f59e0b" />
                      <stop offset="100%" stopColor="#ea580c" />
                    </linearGradient>
                    <linearGradient id="butterfly-wing-right" x1="1" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fef08a" />
                      <stop offset="60%" stopColor="#f59e0b" />
                      <stop offset="100%" stopColor="#ea580c" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>

            {/* Detached Floating Element 2: Magic Sparkles / Fairy Dust near top-right */}
            <div
              className="pointer-events-none absolute -top-3 -right-3 z-20 text-yellow-300 opacity-90 drop-shadow-[0_0_8px_rgba(253,224,71,0.8)] md:-top-5 md:-right-5"
              style={{
                animation: 'pulse 3s ease-in-out infinite',
              }}
            >
              <Sparkles className="h-4.5 w-4.5 md:h-5 md:w-5" />
            </div>
          </>
        )}

        {/* 3. CORE PLANET BODY (Fluid, Height-Aware Living Miniature World) */}
        <div
          className={cn(
            'relative transition-all duration-500 ease-out',
            'h-[min(230px,30vh)] w-[min(230px,30vh)] sm:h-[min(240px,31vh)] sm:w-[min(240px,31vh)] md:h-[min(270px,32vh)] md:w-[min(270px,32vh)] lg:h-[min(310px,33vh)] lg:w-[min(310px,33vh)]',
            isActive && !isLiveCanvas ? 'animate-[floating_6s_ease-in-out_infinite]' : '',
            isHovered ? (isLiveCanvas ? 'scale-[1.03]' : '-translate-y-2 scale-[1.03]') : '',
          )}
        >
          {showFairyGarden3D ? (
            <FairyGardenCanvas
              isVisible={isVisible}
              label={localizedName}
              onFallback={() => setUseFallbackImage(true)}
              className="pointer-events-none absolute top-1/2 left-1/2 h-[142%] w-[142%] -translate-x-1/2 -translate-y-[52%] sm:h-[144%] sm:w-[144%] md:h-[144%] md:w-[144%] lg:h-[144%] lg:w-[144%]"
            />
          ) : showEmbed ? (
            <EmbedPlanetCanvas
              kind={embedKind}
              isVisible={isVisible}
              label={localizedName}
              onFallback={() => setUseFallbackImage(true)}
              className={cn(
                'pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2',
                EMBED_FRAME[embedKind],
              )}
            />
          ) : (
            <img
              src={planet.image}
              alt={localizedName}
              loading={isActive ? 'eager' : 'lazy'}
              fetchPriority={isActive ? 'high' : 'auto'}
              decoding="async"
              className="h-full w-full object-contain drop-shadow-[0_18px_36px_rgba(30,58,138,0.25)] transition-transform duration-500"
              onError={(e) => {
                const img = e.currentTarget
                if (img.dataset.fallbackApplied) return
                img.dataset.fallbackApplied = '1'
                img.src = '/assets/planets/planet_candy_wonderland.webp'
              }}
            />
          )}
          {/* Subtle 3D Island Contact Shadow */}
          <div className="pointer-events-none absolute -bottom-3 left-1/2 -z-10 h-4 w-3/4 -translate-x-1/2 rounded-full bg-indigo-950/15 blur-md" />

          {/* Standalone Detached 3D Pocket Watches for Time Oasis */}
          {isTimeOasis && useFallbackImage && (
            <>
              {/* Floating Pocket Watch - Left */}
              <img
                src="/assets/planets/time_oasis_watch_left.webp"
                alt=""
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute z-10 animate-[float-watch-left_4.2s_ease-in-out_infinite] drop-shadow-[0_6px_12px_rgba(30,58,138,0.2)] select-none motion-reduce:animate-none"
                style={{
                  top: '4.47%',
                  left: '31.02%',
                  width: '18.74%',
                  height: '14.11%',
                }}
              />
              {/* Floating Pocket Watch - Right */}
              <img
                src="/assets/planets/time_oasis_watch_right.webp"
                alt=""
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute z-10 animate-[float-watch-right_5s_ease-in-out_1.8s_infinite] drop-shadow-[0_6px_12px_rgba(30,58,138,0.2)] select-none motion-reduce:animate-none"
                style={{
                  top: '19.54%',
                  left: '78.95%',
                  width: '13.56%',
                  height: '11.96%',
                }}
              />
            </>
          )}
        </div>
      </div>

      {/* 4. NAME BANNER: same pearl layout everywhere, colours follow the planet */}
      <div
        className={cn(
          'relative z-40 -mt-1 flex w-full flex-col items-center transition-transform duration-300 md:mt-0',
          isHovered ? 'scale-105' : '',
        )}
      >
        <PlanetBanner
          planet={planet}
          levels={getPlanetLevelBadges(planet, t).map((badge) => badge.label)}
        />
      </div>
    </div>
  )
}
