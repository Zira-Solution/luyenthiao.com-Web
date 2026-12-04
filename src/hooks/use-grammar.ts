'use client'

import { useQuery } from '@tanstack/react-query'

import { searchPublicGrammarClient } from '@/lib/api/grammar'
import { queryKeys } from '@/lib/query-keys'
import type { GrammarSearchParams } from '@/schemas/grammar'

export function usePublicGrammar(params: GrammarSearchParams = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.publicGrammarSearch(params),
    queryFn: () => searchPublicGrammarClient(params),
    enabled,
    staleTime: 60_000,
  })
}
