import { ROUTES } from '@/constants'
import { fetchPublicExamsClient } from '@/lib/api/student-exams'

/** Resolves the first published Writing/Speaking exam path, falling back to the skill directory. */
export async function resolveSkillStartHref(skill: 'writing' | 'speaking'): Promise<string> {
  const fallback = skill === 'writing' ? ROUTES.WRITE : ROUTES.SPEAKING
  try {
    const list = await fetchPublicExamsClient(undefined, skill)
    const first = list[0]
    return first ? `${fallback}/${encodeURIComponent(first.id)}` : fallback
  } catch {
    return fallback
  }
}
