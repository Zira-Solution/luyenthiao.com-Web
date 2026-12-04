'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  bulkCreateAdminGrammar,
  createAdminGrammar,
  deleteAdminGrammar,
  listAdminGrammar,
  updateAdminGrammar,
} from '@/lib/api/admin/grammar'
import { retryTransient, useIsAuthenticated } from '@/lib/private-query'
import { queryKeys, type AdminGrammarQueryParams } from '@/lib/query-keys'
import type { SaveAdminGrammarInput } from '@/schemas/grammar'

export function useAdminGrammar(params?: AdminGrammarQueryParams) {
  const enabled = useIsAuthenticated()
  return useQuery({
    queryKey: queryKeys.adminGrammar(params),
    queryFn: () => listAdminGrammar(params),
    enabled,
    retry: retryTransient,
  })
}

export function useCreateAdminGrammar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: SaveAdminGrammarInput) => createAdminGrammar(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'grammar'] })
      void qc.invalidateQueries({ queryKey: ['public', 'grammar'] })
    },
  })
}

export function useUpdateAdminGrammar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: Partial<SaveAdminGrammarInput> }) =>
      updateAdminGrammar(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'grammar'] })
      void qc.invalidateQueries({ queryKey: ['public', 'grammar'] })
    },
  })
}

export function useDeleteAdminGrammar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteAdminGrammar(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'grammar'] })
      void qc.invalidateQueries({ queryKey: ['public', 'grammar'] })
    },
  })
}

export function useBulkCreateAdminGrammar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (items: SaveAdminGrammarInput[]) => bulkCreateAdminGrammar(items),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'grammar'] })
      void qc.invalidateQueries({ queryKey: ['public', 'grammar'] })
    },
  })
}
