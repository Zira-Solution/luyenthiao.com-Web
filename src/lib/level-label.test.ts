import { describe, expect, it } from 'vitest'

import {
  isSameChallengeLevel,
  LEVEL_OPTIONS,
  levelLabel,
  normalizeChallengeLevelSlug,
} from '@/lib/level-label'

describe('levelLabel', () => {
  it('maps the seeded slugs', () => {
    expect(levelLabel('starters')).toBe('Starters (Pre A1)')
    expect(levelLabel('movers')).toBe('Movers (A1)')
    expect(levelLabel('flyers')).toBe('Flyers (A2)')
    expect(levelLabel('ket')).toBe('KET (A2)')
    expect(levelLabel('pet')).toBe('PET (B1)')
    expect(levelLabel('ioe')).toBe('IOE')
    expect(levelLabel('toefl_primary')).toBe('TOEFL Primary')
    expect(levelLabel('toefl_junior')).toBe('TOEFL Junior')
    expect(levelLabel('arabian')).toBe('SET Primary')
    expect(levelLabel('melody')).toBe('SET Junior')
    expect(levelLabel('time_kingdom')).toBe('Time Kingdom')
  })

  it('resolves legacy planet slug aliases', () => {
    expect(normalizeChallengeLevelSlug('SET_Primary')).toBe('arabian')
    expect(normalizeChallengeLevelSlug('time_oasis')).toBe('toefl_junior')
    expect(isSameChallengeLevel('set_primary', 'arabian')).toBe(true)
    expect(isSameChallengeLevel('candy', 'starters')).toBe(true)
    expect(levelLabel('frosty')).toBe('KET (A2)')
    expect(levelLabel('coral')).toBe('PET (B1)')
    expect(levelLabel('set_primary')).toBe('SET Primary')
    expect(levelLabel('set_junior')).toBe('SET Junior')
  })

  it('shows an unknown slug as is and an empty one as a dash', () => {
    expect(levelLabel('unknown_level')).toBe('unknown_level')
    expect(levelLabel('')).toBe('—')
    expect(levelLabel('constructor')).toBe('constructor')
  })

  it('offers every known level as a filter option', () => {
    expect(LEVEL_OPTIONS.map((o) => o.value)).toEqual([
      'ioe',
      'starters',
      'movers',
      'flyers',
      'toefl_primary',
      'toefl_junior',
      'ket',
      'pet',
      'arabian',
      'melody',
      'time_kingdom',
    ])
  })
})
