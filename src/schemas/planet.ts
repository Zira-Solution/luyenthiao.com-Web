import { safeRedirectPath } from '@/lib/safe-redirect'
import { z } from '@/lib/zod'

const planetSchema = z.object({
  slug: z.string(),
  name: z.string(),
  nameEn: z.string().optional(),
  subtitle: z.string(),
  subtitleEn: z.string().optional(),
  image: z.string(),
  linkUrl: z.string(),
  glowColor: z.string(),
  ribbonFrom: z.string(),
  ribbonTo: z.string(),
  sortOrder: z.number(),
  mapTotal: z.number().nullish().optional(),
  mapBackground: z.string().nullish().optional(),
})

export const planetsSchema = z.array(planetSchema)

export interface Planet {
  slug: string
  name: string
  nameEn?: string
  description: string
  descriptionEn?: string
  image: string
  glowColor: string
  ribbonFrom: string
  ribbonTo: string
  mapTotal?: number
  mapBackground?: string
  /** Where a click goes: `linkUrl`, else the level's exam list. */
  href: string
  /** True while the target route does not exist yet (`/challenges`: sub-project 5). */
  comingSoon: boolean
}

export function localizePlanet(
  planet: Planet,
  locale: string,
): { name: string; description: string } {
  const isEn = locale === 'en'
  return {
    name: isEn && planet.nameEn?.trim() ? planet.nameEn : planet.name,
    description: isEn && planet.descriptionEn?.trim() ? planet.descriptionEn : planet.description,
  }
}

/**
 * Planets with a live animation. For now the home carousel shows only these; the others stay in the
 * data and on every other page. Remove the filter in `app/(dashboard)/page.tsx` to show them again.
 */
const ANIMATED_PLANET_SLUGS: readonly string[] = [
  'starters',
  'toefl_junior',
  'melody',
  'time_kingdom',
]

export function onlyAnimatedPlanets(planets: readonly Planet[]): Planet[] {
  return planets.filter((planet) => ANIMATED_PLANET_SLUGS.includes(planet.slug))
}

/** Slugs the dashboard never shows (currently all worlds are active). */
const HIDDEN_PLANET_SLUGS: readonly string[] = []

/**
 * Chuẩn hóa hệ thống tên gọi của các Thế Giới Diệu Kỳ (Floating Islands):
 * 1. STARTERS (Pre A1) - Đấu Trường Tri Thức
 * 2. MOVERS (A1) - Vương quốc sóng xanh
 * 3. FLYERS (A2) - Khu Vườn Thần Tiên
 * 4. TOEFL PRIMARY (A2, B1) - Miền Đất Tương Lai
 * 5. TOEFL JUNIOR (A2, B2) - Tinh Cầu Hoa Tiên
 * 6. KET (A2) - Vương Quốc Băng Giá
 * 7. PET (B1) - Xứ Sở San Hô
 * 8. IOE (Cấp 1 - 2) - Đấu Trường Cổ Tích
 * 9. SET PRIMARY (Lớp 3 - 5) - Ốc Đảo Nghìn Lẻ Một Đêm
 * 10. SET JUNIOR (Lớp 6 - 9) - Hòn Đảo Giai Điệu
 */
const PLANET_OVERRIDES: Record<string, Partial<Pick<Planet, 'image' | 'description' | 'name'>>> = {
  starters: {
    name: 'STARTERS',
    image: '/assets/planets/planet_candy_wonderland.webp',
    description: 'Đấu Trường Tri Thức',
  },
  movers: {
    name: 'MOVERS',
    image: '/clone-assets/media/planet_movers.webp',
    description: 'Vương quốc sóng xanh',
  },
  flyers: {
    name: 'FLYERS',
    image: '/clone-assets/media/planet_flyers.webp',
    description: 'Khu Vườn Thần Tiên',
  },
  toefl_primary: {
    name: 'TOEFL PRIMARY',
    image: '/clone-assets/media/planet_toefl_primary.webp',
    description: 'Miền Đất Tương Lai',
  },
  toefl_junior: {
    name: 'TOEFL JUNIOR',
    image: '/assets/planets/planet_time_oasis.webp',
    description: 'Tinh Cầu Hoa Tiên',
  },
  ket: {
    name: 'KET',
    image: '/assets/planets/planet_frosty_wonderland.webp',
    description: 'Vương Quốc Băng Giá',
  },
  pet: {
    name: 'PET',
    image: '/assets/planets/planet_coral_wonderland.webp',
    description: 'Xứ Sở San Hô',
  },
  ioe: {
    name: 'IOE',
    image: '/clone-assets/media/planet_ioe.webp',
    description: 'Đấu Trường Cổ Tích',
  },
  // Aliases & new fantasy worlds
  arabian: {
    name: 'SET PRIMARY',
    image: '/assets/planets/planet_arabian_nights.webp',
    description: 'Ốc Đảo Nghìn Lẻ Một Đêm',
  },
  melody: {
    name: 'SET JUNIOR',
    image: '/assets/planets/planet_melody_island.webp',
    description: 'Hòn Đảo Giai Điệu',
  },
  set_primary: {
    name: 'SET PRIMARY',
    image: '/assets/planets/planet_arabian_nights.webp',
    description: 'Ốc Đảo Nghìn Lẻ Một Đêm',
  },
  set_junior: {
    name: 'SET JUNIOR',
    image: '/assets/planets/planet_melody_island.webp',
    description: 'Hòn Đảo Giai Điệu',
  },
  candy: {
    name: 'STARTERS',
    image: '/assets/planets/planet_candy_wonderland.webp',
    description: 'Đấu Trường Tri Thức',
  },
  frosty: {
    name: 'KET',
    image: '/assets/planets/planet_frosty_wonderland.webp',
    description: 'Vương Quốc Băng Giá',
  },
  coral: {
    name: 'PET',
    image: '/assets/planets/planet_coral_wonderland.webp',
    description: 'Xứ Sở San Hô',
  },
  time: {
    name: 'TOEFL JUNIOR',
    image: '/assets/planets/planet_time_oasis.webp',
    description: 'Tinh Cầu Hoa Tiên',
  },
  time_oasis: {
    name: 'TOEFL JUNIOR',
    image: '/assets/planets/planet_time_oasis.webp',
    description: 'Tinh Cầu Hoa Tiên',
  },
}

export const ADVENTURE_WORLDS: readonly Planet[] = [
  {
    slug: 'toefl_junior',
    name: 'TOEFL JUNIOR',
    description: 'Tinh Cầu Hoa Tiên',
    descriptionEn: 'Fairy Flower Planet',
    image: '/assets/planets/planet_time_oasis.webp',
    glowColor: '#eab308',
    ribbonFrom: '#f59e0b',
    ribbonTo: '#d97706',
    href: '/challenges/toefl_junior',
    comingSoon: false,
  },
  {
    slug: 'ket',
    name: 'KET',
    description: 'Vương Quốc Băng Giá',
    descriptionEn: 'Frosty Wonderland',
    image: '/assets/planets/planet_frosty_wonderland.webp',
    glowColor: '#38bdf8',
    ribbonFrom: '#7dd3fc',
    ribbonTo: '#0284c7',
    href: '/challenges/ket',
    comingSoon: false,
  },
  {
    slug: 'pet',
    name: 'PET',
    description: 'Xứ Sở San Hô',
    descriptionEn: 'Coral Wonderland',
    image: '/assets/planets/planet_coral_wonderland.webp',
    glowColor: '#06b6d4',
    ribbonFrom: '#22d3ee',
    ribbonTo: '#0ea5e9',
    href: '/challenges/pet',
    comingSoon: false,
  },
  {
    slug: 'ioe',
    name: 'IOE',
    description: 'Đấu Trường Cổ Tích',
    descriptionEn: 'Fairy Tale Arena',
    image: '/clone-assets/media/planet_ioe.webp',
    glowColor: '#3b82f6',
    ribbonFrom: '#3b82f6',
    ribbonTo: '#4f46e5',
    href: '/challenges',
    comingSoon: false,
  },
  {
    slug: 'arabian',
    name: 'SET PRIMARY',
    description: 'Ốc Đảo Nghìn Lẻ Một Đêm',
    descriptionEn: 'Arabian Nights Oasis',
    image: '/assets/planets/planet_arabian_nights.webp',
    glowColor: '#f59e0b',
    ribbonFrom: '#fbbf24',
    ribbonTo: '#d97706',
    href: '/challenges/arabian',
    comingSoon: false,
  },
  {
    slug: 'melody',
    name: 'SET JUNIOR',
    description: 'Hòn Đảo Giai Điệu',
    descriptionEn: 'Melody Island',
    image: '/assets/planets/planet_melody_island.webp',
    glowColor: '#ec4899',
    ribbonFrom: '#f472b6',
    ribbonTo: '#db2777',
    href: '/challenges/melody',
    comingSoon: false,
  },
  {
    slug: 'time_kingdom',
    name: 'TIME KINGDOM',
    description: 'Vương Quốc Thời Gian',
    descriptionEn: 'Time Kingdom',
    image: '/planets/clock_kingdom/poster.webp',
    glowColor: '#f59e0b',
    ribbonFrom: '#fbbf24',
    ribbonTo: '#ea580c',
    href: '/challenges',
    comingSoon: false,
  },
]

const LEGACY_PLANET_IMAGE_UPGRADES: Record<string, string> = {
  '/clone-assets/media/planet_candy.png': '/assets/planets/planet_candy_wonderland.webp',
  '/clone-assets/media/planet_candy.webp': '/assets/planets/planet_candy_wonderland.webp',
  '/assets/planets/planet_candy_wonderland.png': '/assets/planets/planet_candy_wonderland.webp',
  '/clone-assets/media/planet_movers.png': '/clone-assets/media/planet_movers.webp',
  '/clone-assets/media/planet_flyers.png': '/clone-assets/media/planet_flyers.webp',
  '/clone-assets/media/planet_toefl_primary.png': '/clone-assets/media/planet_toefl_primary.webp',
  '/assets/planets/planet_time_oasis.png': '/assets/planets/planet_time_oasis.webp',
  '/clone-assets/media/plannet_TOEFL-JUNIOR.2f455b82.png': '/assets/planets/planet_time_oasis.webp',
  '/clone-assets/media/plannet_TOEFL-JUNIOR.2f455b82.webp':
    '/assets/planets/planet_time_oasis.webp',
  '/assets/planets/planet_frosty_wonderland.png': '/assets/planets/planet_frosty_wonderland.webp',
  '/clone-assets/media/plannet_KET.60d24f71.png': '/assets/planets/planet_frosty_wonderland.webp',
  '/clone-assets/media/plannet_KET.60d24f71.webp': '/assets/planets/planet_frosty_wonderland.webp',
  '/assets/planets/planet_coral_wonderland.png': '/assets/planets/planet_coral_wonderland.webp',
  '/clone-assets/media/planet_ioe.png': '/clone-assets/media/planet_ioe.webp',
  '/clone-assets/media/plannet_IOE.882aae1f.png': '/clone-assets/media/planet_ioe.webp',
  '/clone-assets/media/plannet_IOE.882aae1f.webp': '/clone-assets/media/planet_ioe.webp',
  '/assets/planets/planet_arabian_nights.png': '/assets/planets/planet_arabian_nights.webp',
  '/assets/planets/planet_melody_island.png': '/assets/planets/planet_melody_island.webp',
}

export function upgradeLegacyPlanetImage(url: string): string {
  return LEGACY_PLANET_IMAGE_UPGRADES[url] ?? url
}

const STARTERS_SLUGS = new Set(['starters', 'candy'])
const LEGACY_STARTERS_SUBTITLES = new Set(['hòn đảo kẹo ngọt'])

const FAIRY_FLOWER_SLUGS = new Set(['toefl_junior', 'time', 'time_oasis'])
const LEGACY_TIME_OASIS_SUBTITLES = new Set([
  'ốc đảo thời gian',
  'tinh cầu hoa tiên',
  'time oasis',
  'fairy flower planet',
])

export function formatWorldSubtitle(subtitle: string, slug?: string): string {
  const trimmed = subtitle.trim()
  if (trimmed) {
    if (
      slug &&
      FAIRY_FLOWER_SLUGS.has(slug.toLowerCase()) &&
      LEGACY_TIME_OASIS_SUBTITLES.has(trimmed.toLowerCase())
    ) {
      return 'Tinh Cầu Hoa Tiên'
    }
    // Loại bỏ hoàn toàn các từ "hành tinh", "tinh cầu" nếu còn sót
    const worded = trimmed
      .replace(/hành tinh\s*/gi, 'Hòn đảo ')
      .replace(/tinh cầu\s*/gi, 'Hòn đảo ')
    // The renamed STARTERS island: stored or cached data may still carry the old default name.
    // Checked after the rewrite above, which is how "Hành tinh Kẹo Ngọt" becomes that old name.
    if (
      slug &&
      STARTERS_SLUGS.has(slug.toLowerCase()) &&
      LEGACY_STARTERS_SUBTITLES.has(worded.normalize('NFC').toLowerCase())
    ) {
      return 'Đấu Trường Tri Thức'
    }
    return worded
  }
  if (slug && PLANET_OVERRIDES[slug]?.description) {
    return PLANET_OVERRIDES[slug].description!
  }
  return ''
}

export function toPlanets(rows: z.output<typeof planetsSchema>): Planet[] {
  const mapped = rows
    .filter((row) => !HIDDEN_PLANET_SLUGS.includes(row.slug))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((row) => {
      const override = PLANET_OVERRIDES[row.slug]
      const href =
        row.linkUrl && safeRedirectPath(row.linkUrl) === row.linkUrl
          ? row.linkUrl
          : `/testlevels/${row.slug}`
      const description = formatWorldSubtitle(row.subtitle, row.slug)
      const name = row.name.trim() || override?.name || row.slug
      const nameEn = row.nameEn?.trim() || undefined
      const fallbackDescEn = ADVENTURE_WORLDS.find((w) => w.slug === row.slug)?.descriptionEn
      const descriptionEn = row.subtitleEn?.trim() || fallbackDescEn || undefined
      const rawImage = row.image.trim()
      const image = rawImage
        ? upgradeLegacyPlanetImage(rawImage)
        : (override?.image ?? '/assets/planets/planet_candy_wonderland.webp')
      return {
        slug: row.slug,
        name,
        ...(nameEn ? { nameEn } : {}),
        description,
        ...(descriptionEn ? { descriptionEn } : {}),
        image,
        glowColor: row.glowColor,
        ribbonFrom: row.ribbonFrom,
        ribbonTo: row.ribbonTo,
        ...(typeof row.mapTotal === 'number' ? { mapTotal: row.mapTotal } : {}),
        ...(row.mapBackground ? { mapBackground: row.mapBackground } : {}),
        href,
        comingSoon: false,
      }
    })

  const existingSlugs = new Set(mapped.map((p) => p.slug))
  for (const adventureWorld of ADVENTURE_WORLDS) {
    if (!existingSlugs.has(adventureWorld.slug)) {
      mapped.push(adventureWorld)
    }
  }

  return mapped
}
