/** Level slugs seeded by the backend (`planets`, `exams.levelSlug`, `vocab.level`). */
const LEVEL_LABELS: Record<string, string> = {
  ioe: 'IOE',
  starters: 'Starters (Pre A1)',
  movers: 'Movers (A1)',
  flyers: 'Flyers (A2)',
  toefl_primary: 'TOEFL Primary',
  toefl_junior: 'TOEFL Junior',
  ket: 'KET (A2)',
  pet: 'PET (B1)',
  arabian: 'SET Primary',
  melody: 'SET Junior',
  time_kingdom: 'Time Kingdom',
}

export const CHALLENGE_LEVEL_ALIASES: Record<string, string> = {
  set_primary: 'arabian',
  set_junior: 'melody',
  time: 'toefl_junior',
  time_oasis: 'toefl_junior',
  candy: 'starters',
  frosty: 'ket',
  coral: 'pet',
}

export function normalizeChallengeLevelSlug(slug: string): string {
  const normalized = slug.trim().toLowerCase()
  return CHALLENGE_LEVEL_ALIASES[normalized] ?? normalized
}

export function isSameChallengeLevel(a: string, b: string): boolean {
  return normalizeChallengeLevelSlug(a) === normalizeChallengeLevelSlug(b)
}

export const LEVEL_OPTIONS = Object.entries(LEVEL_LABELS).map(([value, label]) => ({
  value,
  label,
}))

export function levelLabel(slug: string): string {
  if (!slug) return '—'
  const canonical = normalizeChallengeLevelSlug(slug)
  return Object.hasOwn(LEVEL_LABELS, canonical) ? (LEVEL_LABELS[canonical] ?? slug) : slug
}
