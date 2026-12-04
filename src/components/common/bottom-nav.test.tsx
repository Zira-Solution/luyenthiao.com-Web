import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { BottomNav } from '@/components/common/bottom-nav'
import planets from '@/schemas/__fixtures__/planets.json'
import { planetsSchema, toPlanets } from '@/schemas/planet'

const push = vi.fn()
const samplePlanets = toPlanets(planetsSchema.parse(planets))

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push }),
}))

describe('BottomNav Mascot and Actions', () => {
  afterEach(() => {
    cleanup()
    push.mockReset()
  })

  it('renders the lion mascot in the center dock', () => {
    render(<BottomNav planets={samplePlanets} />)

    expect(screen.getByAltText('Luyện Thi Ảo Mascot')).toBeInTheDocument()
    expect(screen.getByText('LUYỆN THI ẢO')).toBeInTheDocument()
  })

  it('renders real student routes instead of dead # links and toggles the planet picker', () => {
    const { container } = render(<BottomNav planets={samplePlanets} />)

    expect(screen.getByText('TẤT CẢ')).toBeInTheDocument()
    expect(screen.getByText('SỔ TAY')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /KHO TỪ VỰNG/i })).toHaveAttribute('href', '/vocab')
    expect(screen.getByRole('link', { name: /ĐẤU TRƯỜNG/i })).toHaveAttribute('href', '/challenges')
    expect(screen.getByRole('link', { name: /XẾP HẠNG/i })).toHaveAttribute('href', '/ranking')

    for (const img of Array.from(container.querySelectorAll('img'))) {
      expect(img.getAttribute('src')).not.toMatch(/\.png$/i)
    }

    fireEvent.click(screen.getByRole('button', { name: /TẤT CẢ CẤP ĐỘ/i }))
    expect(screen.getByRole('menuitem', { name: /STARTERS/i })).toHaveAttribute(
      'href',
      '/testlevels/starters',
    )
  })
})
