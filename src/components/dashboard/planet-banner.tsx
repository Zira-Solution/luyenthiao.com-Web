import { useLocale } from 'next-intl'
import { useId } from 'react'

import { cn } from '@/lib/utils'
import { localizePlanet, type Planet } from '@/schemas/planet'

/** Theme colours of one planet's banner. Layout, typography and title colour are shared by all. */
interface BannerTheme {
  name: string
  /** Bottom stop of the near-white title fill. */
  tint: string
  sparkle: string
  /** Classes for the two hairlines around the sparkle. */
  line: string
  subtitle: string
  /** Level pill tones, used in turn. */
  pills: readonly string[]
}

const AMBER_PILL = 'border-amber-300/75 bg-amber-100/85 text-amber-900'

const theme = (
  name: string,
  colours: Omit<BannerTheme, 'name' | 'sparkle'> & { sparkle?: string },
): BannerTheme => ({ name, sparkle: '#f59e0b', ...colours })

const FAIRY = theme('fairy', {
  tint: '#faf5ff',
  line: 'to-purple-800/45',
  subtitle: 'text-[#4c1d95]',
  pills: [AMBER_PILL, 'border-purple-300/75 bg-purple-100/85 text-purple-900'],
})

const CANDY = theme('candy', {
  tint: '#fff1f2',
  line: 'to-pink-700/45',
  subtitle: 'text-pink-900',
  pills: ['border-pink-300/75 bg-pink-100/85 text-pink-900', AMBER_PILL],
})

const MELODY = theme('melody', {
  tint: '#eef2ff',
  sparkle: '#ec4899',
  line: 'to-indigo-800/45',
  subtitle: 'text-indigo-900',
  pills: ['border-indigo-300/75 bg-indigo-100/85 text-indigo-900', AMBER_PILL],
})

const CLOCK = theme('clock', {
  tint: '#fffbeb',
  line: 'to-orange-800/45',
  subtitle: 'text-orange-900',
  pills: [AMBER_PILL, 'border-orange-300/75 bg-orange-100/85 text-orange-900'],
})

const ICE = theme('ice', {
  tint: '#f0f9ff',
  line: 'to-sky-800/45',
  subtitle: 'text-sky-900',
  pills: ['border-sky-300/75 bg-sky-100/85 text-sky-900', AMBER_PILL],
})

const LAGOON = theme('lagoon', {
  tint: '#f0fdfa',
  line: 'to-teal-800/45',
  subtitle: 'text-teal-900',
  pills: ['border-teal-300/75 bg-teal-100/85 text-teal-900', AMBER_PILL],
})

const DEFAULT_THEME = theme('default', {
  tint: '#eff6ff',
  line: 'to-blue-800/45',
  subtitle: 'text-blue-900',
  pills: ['border-blue-300/75 bg-blue-100/85 text-blue-900', AMBER_PILL],
})

const THEMES: Record<string, BannerTheme> = {
  toefl_junior: FAIRY,
  time: FAIRY,
  time_oasis: FAIRY,
  starters: CANDY,
  candy: CANDY,
  melody: MELODY,
  set_junior: MELODY,
  time_kingdom: CLOCK,
  arabian: CLOCK,
  set_primary: CLOCK,
  flyers: CLOCK,
  ket: ICE,
  frosty: ICE,
  movers: ICE,
  pet: LAGOON,
  coral: LAGOON,
}

const TITLE_SIZE = 35
/** Owner request: one purple for every title, with a bold outline. */
const TITLE_OUTLINE = '#7e22ce'
const TITLE_SHADOW = '#581c87'
const TITLE_OUTLINE_WIDTH = 8
const TITLE_ROOM = 336
/** Average glyph width of the heading font in capitals, as a share of the font size. */
const GLYPH_RATIO = 0.62

interface PlanetBannerProps {
  planet: Planet
  levels: string[]
}

export function PlanetBanner({ planet, levels }: PlanetBannerProps): React.ReactElement {
  const uid = useId()
  const locale = useLocale()
  const arcId = `${uid}-arc`
  const fillId = `${uid}-fill`
  const shadowId = `${uid}-shadow`
  const colours = THEMES[planet.slug.toLowerCase()] ?? DEFAULT_THEME
  const localized = localizePlanet(planet, locale)
  const title = localized.name.toUpperCase()
  const tooWide = title.length * TITLE_SIZE * GLYPH_RATIO > TITLE_ROOM

  return (
    <div className="flex flex-col items-center select-none">
      <h2 className="sr-only">{localized.name}</h2>
      <svg
        data-planet-banner="pearl"
        data-planet-theme={colours.name}
        aria-hidden="true"
        viewBox="0 0 400 50"
        className="h-auto w-[260px] overflow-visible sm:w-[285px] md:w-[305px] lg:w-[325px]"
      >
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor={colours.tint} />
          </linearGradient>
          <filter id={shadowId} x="-10%" y="-20%" width="120%" height="150%">
            <feDropShadow
              dx="0"
              dy="4.5"
              stdDeviation="3.5"
              floodColor={TITLE_SHADOW}
              floodOpacity="0.45"
            />
          </filter>
          <path id={arcId} d="M 24 38 L 376 38" fill="none" />
        </defs>
        <g filter={`url(#${shadowId})`}>
          <text
            className="font-heading font-extrabold"
            fontSize={TITLE_SIZE}
            letterSpacing="1.6"
            textAnchor="middle"
            fill={`url(#${fillId})`}
            stroke={TITLE_OUTLINE}
            strokeWidth={TITLE_OUTLINE_WIDTH}
            strokeLinejoin="round"
            paintOrder="stroke"
          >
            <textPath
              href={`#${arcId}`}
              startOffset="50%"
              {...(tooWide ? { textLength: TITLE_ROOM, lengthAdjust: 'spacingAndGlyphs' } : {})}
            >
              {title}
            </textPath>
          </text>
        </g>
      </svg>

      {/* Hairline pearl divider */}
      <div aria-hidden="true" className="mt-1 flex w-44 items-center justify-center gap-2">
        <span className={cn('h-px flex-1 bg-gradient-to-r from-transparent', colours.line)} />
        <svg
          viewBox="0 0 16 16"
          fill="none"
          className="h-3 w-3 shrink-0 drop-shadow-[0_0_4px_rgba(255,255,255,0.95)]"
        >
          <path d="M8 1L9.8 6.2L15 8L9.8 9.8L8 15L6.2 9.8L1 8L6.2 6.2Z" fill={colours.sparkle} />
        </svg>
        <span className={cn('h-px flex-1 bg-gradient-to-l from-transparent', colours.line)} />
      </div>

      <p
        className={cn(
          'font-heading mt-1 text-center text-sm font-bold tracking-wide drop-shadow-[0_1px_10px_rgba(255,255,255,0.95)] sm:text-[15px]',
          colours.subtitle,
        )}
      >
        {localized.description}
      </p>

      {levels.length > 0 && (
        <div data-planet-level className="mt-1.5 flex items-center justify-center gap-1.5">
          {levels.map((level, idx) => (
            <span
              key={level}
              className={cn(
                'rounded-md border px-2.5 py-0.5 text-xs font-extrabold tracking-wide shadow-xs',
                colours.pills[idx % colours.pills.length],
              )}
            >
              {level}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
