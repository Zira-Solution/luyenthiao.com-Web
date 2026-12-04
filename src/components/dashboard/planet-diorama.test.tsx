import { render } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { describe, expect, it } from 'vitest'

import { PlanetDiorama } from '@/components/dashboard/planet-diorama'
import enMessages from '@/messages/en.json'
import planets from '@/schemas/__fixtures__/planets.json'
import { planetsSchema, toPlanets, type Planet } from '@/schemas/planet'

function findPlanet(slug: string): Planet {
  const planet = toPlanets(planetsSchema.parse(planets)).find((p) => p.slug === slug)
  if (!planet) throw new Error(`fixture has no ${slug} planet`)
  return planet
}

function renderPlanet(slug: string): HTMLElement {
  const { container } = render(
    <PlanetDiorama planet={findPlanet(slug)} isActive={true} isVisible={true} />,
  )
  return container
}

const bannerOf = (container: HTMLElement): Element | null =>
  container.querySelector('[data-planet-banner="pearl"]')

describe('PlanetDiorama banner', () => {
  it.each([
    ['toefl_junior', 'fairy'],
    ['starters', 'candy'],
    ['melody', 'melody'],
    ['time_kingdom', 'clock'],
    ['ket', 'ice'],
  ])('uses the pearl banner in the theme colours for %s', (slug, theme) => {
    const banner = bannerOf(renderPlanet(slug))
    expect(banner?.getAttribute('data-planet-theme')).toBe(theme)
    expect(banner?.querySelector('image')).toBeNull()
  })

  it('writes every planet title with the same thick purple outline', () => {
    const styles = ['toefl_junior', 'starters', 'melody', 'time_kingdom', 'ket'].map((slug) => {
      const text = bannerOf(renderPlanet(slug))?.querySelector('text')
      return `${text?.getAttribute('stroke')} ${text?.getAttribute('stroke-width')}`
    })
    expect(new Set(styles)).toEqual(new Set(['#7e22ce 8']))
  })

  it('falls back to a default theme for an unknown planet', () => {
    const planet: Planet = { ...findPlanet('ket'), slug: 'brand_new', image: '/x.png' }
    const { container } = render(<PlanetDiorama planet={planet} isActive={true} isVisible={true} />)
    expect(bannerOf(container)?.getAttribute('data-planet-theme')).toBe('default')
  })

  it('writes the name in the banner and keeps a readable heading', () => {
    const container = renderPlanet('toefl_junior')
    expect(bannerOf(container)?.querySelector('textPath')?.textContent).toBe('TOEFL JUNIOR')
    expect(container.querySelector('h2')?.textContent).toContain('TOEFL JUNIOR')
  })

  it('renders one pill per level and omits them when there is no level', () => {
    const pills = (slug: string): (string | null)[] =>
      Array.from(renderPlanet(slug).querySelectorAll('[data-planet-level] span')).map(
        (el) => el.textContent,
      )
    expect(pills('toefl_junior')).toEqual(['A2', 'B2'])
    expect(pills('starters')).toEqual(['Pre A1'])
    expect(renderPlanet('time_kingdom').querySelector('[data-planet-level]')).toBeNull()
  })

  it('renders the animated Music planet instead of the static image for melody', () => {
    const melody: Planet = {
      ...findPlanet('toefl_junior'),
      slug: 'melody',
      name: 'SET JUNIOR',
      image: '/assets/planets/planet_melody_island.webp',
    }
    const { container } = render(<PlanetDiorama planet={melody} isActive={true} isVisible={true} />)
    expect(container.querySelector('[data-planet-canvas="music"]')).not.toBeNull()
    expect(container.querySelector('img[src*="planet_melody_island"]')).toBeNull()
  })

  it('renders the animated Time Kingdom planet without a made-up level badge', () => {
    const { container } = render(
      <PlanetDiorama planet={findPlanet('time_kingdom')} isActive={true} isVisible={true} />,
    )
    expect(container.querySelector('[data-planet-canvas="clock"]')).not.toBeNull()
    expect(container.querySelector('img[src*="clock_kingdom"]')).toBeNull()
    expect(container.textContent).toContain('Vương Quốc Thời Gian')
    expect(container.textContent).not.toContain('A1')
  })

  it('renders the animated toy planet for STARTERS and keeps its level badge', () => {
    const { container } = render(
      <PlanetDiorama planet={findPlanet('starters')} isActive={true} isVisible={true} />,
    )
    expect(container.querySelector('[data-planet-canvas="toy"]')).not.toBeNull()
    expect(container.querySelector('img[src*="planet_candy_wonderland"]')).toBeNull()
    expect(container.textContent).toContain('Pre A1')
  })

  it('renders Tinh Cầu Hoa Tiên subtitle for toefl_junior', () => {
    const { container } = render(
      <PlanetDiorama planet={findPlanet('toefl_junior')} isActive={true} isVisible={true} />,
    )
    expect(container.textContent).toContain('Tinh Cầu Hoa Tiên')
    expect(container.textContent).not.toContain('Ốc Đảo Thời Gian')
  })

  it('renders English planet subtitle when locale is en', () => {
    const { container } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <PlanetDiorama planet={findPlanet('time_kingdom')} isActive={true} isVisible={true} />
      </NextIntlClientProvider>,
    )
    expect(container.textContent).toContain('Time Kingdom')
    expect(container.textContent).not.toContain('Vương Quốc Thời Gian')
  })
})
