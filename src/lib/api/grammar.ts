import { parseOrThrow } from '@/lib/api/parse'
import { apiFetch } from '@/lib/api-client'
import {
  grammarTopicListSchema,
  type GrammarSearchParams,
  type GrammarTopic,
} from '@/schemas/grammar'

export async function searchPublicGrammarClient(
  params: GrammarSearchParams = {},
): Promise<GrammarTopic[]> {
  const sp = new URLSearchParams()
  const q = params.q?.trim()
  const level = params.level?.trim()
  if (q) sp.set('q', q)
  if (level && level !== 'ALL') sp.set('level', level)
  const qs = sp.toString()
  const path = qs ? `/grammar/public?${qs}` : '/grammar/public'
  const raw = await apiFetch<unknown>(path)
  return parseOrThrow(grammarTopicListSchema, raw, path)
}
