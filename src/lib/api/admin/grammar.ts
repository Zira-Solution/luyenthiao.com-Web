import { parseOrThrow } from '@/lib/api/parse'
import { authFetch } from '@/lib/api-client'
import type { AdminGrammarQueryParams } from '@/lib/query-keys'
import {
  grammarTopicSchema,
  pagedAdminGrammarSchema,
  type GrammarTopic,
  type PagedAdminGrammar,
  type SaveAdminGrammarInput,
} from '@/schemas/grammar'

function buildGrammarQuery(params?: AdminGrammarQueryParams): string {
  const sp = new URLSearchParams()
  if (params?.level && params.level !== 'all') sp.set('level', params.level)
  if (typeof params?.active === 'boolean') sp.set('active', String(params.active))
  if (params?.q?.trim()) sp.set('q', params.q.trim())
  sp.set('page', String(params?.page && params.page >= 1 ? params.page : 1))
  sp.set('limit', String(params?.limit && params.limit >= 1 ? params.limit : 20))
  return `?${sp.toString()}`
}

export async function listAdminGrammar(
  params?: AdminGrammarQueryParams,
): Promise<PagedAdminGrammar> {
  const res = await authFetch<unknown>(`/grammar${buildGrammarQuery(params)}`)
  return parseOrThrow(pagedAdminGrammarSchema, res, '/grammar')
}

export async function createAdminGrammar(input: SaveAdminGrammarInput): Promise<GrammarTopic> {
  const res = await authFetch<unknown>('/grammar', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return parseOrThrow(grammarTopicSchema, res, '/grammar')
}

export async function updateAdminGrammar(
  id: number,
  input: Partial<SaveAdminGrammarInput>,
): Promise<GrammarTopic> {
  const res = await authFetch<unknown>(`/grammar/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  })
  return parseOrThrow(grammarTopicSchema, res, '/grammar/:id')
}

export async function deleteAdminGrammar(id: number): Promise<unknown> {
  return authFetch<unknown>(`/grammar/${id}`, { method: 'DELETE' })
}

export async function bulkCreateAdminGrammar(
  items: SaveAdminGrammarInput[],
): Promise<{ createdCount: number }> {
  return authFetch<{ createdCount: number }>('/grammar/bulk', {
    method: 'POST',
    body: JSON.stringify({ items }),
  })
}
