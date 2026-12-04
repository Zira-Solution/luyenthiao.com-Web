import { describe, expect, it } from 'vitest'

import planets from '@/schemas/__fixtures__/planets.json'
import {
  formatWorldSubtitle,
  localizePlanet,
  onlyAnimatedPlanets,
  planetsSchema,
  toPlanets,
} from '@/schemas/planet'

describe('planets', () => {
  it('renames the old STARTERS island name coming from stored data, but keeps a custom one', () => {
    expect(formatWorldSubtitle('Hòn đảo Kẹo Ngọt', 'starters')).toBe('Đấu Trường Tri Thức')
    expect(formatWorldSubtitle('Hòn Đảo Kẹo Ngọt', 'candy')).toBe('Đấu Trường Tri Thức')
    // stored wording that the generic rewrite turns into the old name
    expect(formatWorldSubtitle('Hành tinh Kẹo Ngọt', 'starters')).toBe('Đấu Trường Tri Thức')
    expect(formatWorldSubtitle('Tinh cầu Kẹo Ngọt', 'starters')).toBe('Đấu Trường Tri Thức')
    expect(formatWorldSubtitle('Lâu Đài Của Lớp A', 'starters')).toBe('Lâu Đài Của Lớp A')
  })

  it('keeps only the animated planets for the home carousel', () => {
    const all = toPlanets(planetsSchema.parse(planets))
    expect(onlyAnimatedPlanets(all).map((p) => p.slug)).toEqual([
      'starters',
      'toefl_junior',
      'melody',
      'time_kingdom',
    ])
    expect(all.length).toBeGreaterThan(4)
  })

  it('parses the real payload and maps it in sortOrder', () => {
    const result = toPlanets(planetsSchema.parse(planets))
    expect(result.map((p) => p.slug)).toEqual([
      'starters',
      'movers',
      'flyers',
      'toefl_primary',
      'toefl_junior',
      'ket',
      'pet',
      'ioe',
      'arabian',
      'melody',
      'time_kingdom',
    ])
    expect(result[0]).toEqual({
      slug: 'starters',
      name: 'STARTERS',
      nameEn: 'STARTERS',
      description: 'Đấu Trường Tri Thức',
      descriptionEn: 'Sweet Candy Island',
      image: '/assets/planets/planet_candy_wonderland.webp',
      mapBackground: '/clone-assets/exam/bg-map.73c46437.jpg',
      mapTotal: 200,
      glowColor: '#ec4899',
      ribbonFrom: '#f472b6',
      ribbonTo: '#fb7185',
      href: '/testlevels/starters',
      comingSoon: false,
    })
  })

  it('uses a safe linkUrl as href and unlocks /challenges', () => {
    const rows = planetsSchema.parse(planets)
    const starters = rows.find((row) => row.slug === 'starters')
    if (!starters) throw new Error('fixture has no starters row')
    const [planet] = toPlanets([{ ...starters, linkUrl: '/challenges' }])
    expect(planet?.href).toBe('/challenges')
    expect(planet?.comingSoon).toBe(false)
  })

  it('includes the ioe planet with arena diorama', () => {
    const result = toPlanets(planetsSchema.parse(planets))
    const ioe = result.find((p) => p.slug === 'ioe')
    expect(ioe).toBeDefined()
    expect(ioe?.name).toBe('IOE')
    expect(ioe?.description).toBe('Đấu Trường Cổ Tích')
  })

  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    'javascript:alert(1)',
    '/\t/evil.example',
    '/\n/evil.example',
    '/\r/evil.example',
  ])('ignores the unsafe linkUrl %s', (linkUrl) => {
    const rows = planetsSchema.parse(planets).map((row) => ({ ...row, linkUrl }))
    for (const planet of toPlanets(rows).filter(
      (p) =>
        ![
          'toefl_junior',
          'ket',
          'pet',
          'ioe',
          'arabian',
          'melody',
          'time_kingdom',
          'candy',
          'coral',
          'time',
          'frosty',
        ].includes(p.slug),
    )) {
      expect(planet.href).toBe(`/testlevels/${planet.slug}`)
      expect(planet.comingSoon).toBe(false)
    }
  })

  it('ưu tiên tên, ảnh và mô tả từ Admin API thay vì PLANET_OVERRIDES cứng', () => {
    const rows = planetsSchema.parse(planets)
    const starters = rows.find((row) => row.slug === 'starters')!
    const [custom] = toPlanets([
      {
        ...starters,
        name: 'STARTERS CUSTOM',
        subtitle: 'Thế giới mới từ Admin',
        image: 'https://cdn.example.com/custom-planet.png',
      },
    ])
    expect(custom?.name).toBe('STARTERS CUSTOM')
    expect(custom?.description).toBe('Thế giới mới từ Admin')
    expect(custom?.image).toBe('https://cdn.example.com/custom-planet.png')
  })

  it('nâng cấp các đường dẫn ảnh cũ (.png / planet_candy.webp) từ DB sang bản .webp hiện có', () => {
    const rows = planetsSchema.parse(planets)
    const starters = rows.find((row) => row.slug === 'starters')!
    const movers = rows.find((row) => row.slug === 'movers')!
    const toeflPrimary = rows.find((row) => row.slug === 'toefl_primary')!
    const mapped = toPlanets([
      { ...starters, image: '/clone-assets/media/planet_candy.png' },
      { ...movers, image: '/clone-assets/media/planet_movers.png' },
      { ...toeflPrimary, image: '/clone-assets/media/planet_toefl_primary.png' },
    ])
    expect(mapped.find((p) => p.slug === 'starters')?.image).toBe(
      '/assets/planets/planet_candy_wonderland.webp',
    )
    expect(mapped.find((p) => p.slug === 'movers')?.image).toBe(
      '/clone-assets/media/planet_movers.webp',
    )
    expect(mapped.find((p) => p.slug === 'toefl_primary')?.image).toBe(
      '/clone-assets/media/planet_toefl_primary.webp',
    )
  })

  it('mở toàn bộ 10 thế giới mặc định (không còn khóa comingSoon cứng ở ADVENTURE_WORLDS)', () => {
    const full = toPlanets(planetsSchema.parse(planets))
    const starters = planetsSchema.parse(planets).find((row) => row.slug === 'starters')!
    const fallbackMerged = toPlanets([starters])

    expect(full.length).toBeGreaterThanOrEqual(10)
    expect(fallbackMerged.some((w) => w.slug === 'toefl_junior')).toBe(true)
    expect(fallbackMerged.some((w) => w.slug === 'ket')).toBe(true)
    expect(fallbackMerged.some((w) => w.slug === 'pet')).toBe(true)
    for (const world of [...full, ...fallbackMerged]) {
      expect(world.comingSoon).toBe(false)
    }
  })

  it('hiển thị Tinh Cầu Hoa Tiên cho toefl_junior kể cả khi backend trả về tên cũ Ốc Đảo Thời Gian', () => {
    const rows = planetsSchema.parse(planets)
    const toeflJunior = rows.find((row) => row.slug === 'toefl_junior')!
    const [mappedLegacy] = toPlanets([{ ...toeflJunior, subtitle: 'Ốc Đảo Thời Gian' }])
    const [mappedCurrent] = toPlanets([{ ...toeflJunior, subtitle: 'Tinh Cầu Hoa Tiên' }])
    expect(mappedLegacy?.description).toBe('Tinh Cầu Hoa Tiên')
    expect(mappedCurrent?.description).toBe('Tinh Cầu Hoa Tiên')
  })

  it('localizePlanet picks English nameEn and descriptionEn when locale is en', () => {
    const result = toPlanets(planetsSchema.parse(planets))
    const timeKingdom = result.find((p) => p.slug === 'time_kingdom')!
    expect(localizePlanet(timeKingdom, 'vi')).toEqual({
      name: 'TIME KINGDOM',
      description: 'Vương Quốc Thời Gian',
    })
    expect(localizePlanet(timeKingdom, 'en')).toEqual({
      name: 'TIME KINGDOM',
      description: 'Time Kingdom',
    })
  })
})
