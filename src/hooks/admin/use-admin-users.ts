'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { getAdminUserDetail, listAdminUsers, updateAdminUser } from '@/lib/api/admin/users'
import { retryTransient, useIsAuthenticated } from '@/lib/private-query'
import { queryKeys, type AdminUserQueryParams } from '@/lib/query-keys'
import type { UpdateAdminUserInput } from '@/schemas/admin-users'

export function useAdminUsers(params?: AdminUserQueryParams) {
  const enabled = useIsAuthenticated()
  return useQuery({
    queryKey: queryKeys.adminUsers(params),
    queryFn: () => listAdminUsers(params),
    enabled,
    retry: retryTransient,
  })
}

export function useAdminUserDetail(id: number | null) {
  const enabled = useIsAuthenticated()
  return useQuery({
    queryKey: queryKeys.adminUserDetail(id ?? 0),
    queryFn: () => getAdminUserDetail(id!),
    enabled: enabled && Boolean(id && id > 0),
    retry: retryTransient,
  })
}

export function useUpdateAdminUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateAdminUserInput }) =>
      updateAdminUser(id, input),
    onSuccess: (_, { id }) => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      void qc.invalidateQueries({ queryKey: queryKeys.adminUserDetail(id) })
      void qc.invalidateQueries({ queryKey: queryKeys.adminStats() })
    },
  })
}
