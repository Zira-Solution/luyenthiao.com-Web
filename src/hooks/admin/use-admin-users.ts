'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  adjustAdminUserPoints,
  bulkActionAdminUsers,
  bulkCreateAdminUsers,
  createAdminUser,
  getAdminUserDetail,
  listAdminUsers,
  resetAdminUserPassword,
  updateAdminUser,
} from '@/lib/api/admin/users'
import { retryTransient, useIsAuthenticated } from '@/lib/private-query'
import { queryKeys, type AdminUserQueryParams } from '@/lib/query-keys'
import type {
  AdjustUserPointsInput,
  BulkCreateAdminUsersInput,
  BulkUserActionInput,
  CreateAdminUserInput,
  UpdateAdminUserInput,
} from '@/schemas/admin-users'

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

export function useCreateAdminUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateAdminUserInput) => createAdminUser(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      void qc.invalidateQueries({ queryKey: queryKeys.adminStats() })
    },
  })
}

export function useBulkCreateAdminUsers() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: BulkCreateAdminUsersInput) => bulkCreateAdminUsers(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      void qc.invalidateQueries({ queryKey: queryKeys.adminStats() })
    },
  })
}

export function useResetAdminUserPassword() {
  return useMutation({
    mutationFn: ({ id, newPassword }: { id: number; newPassword: string }) =>
      resetAdminUserPassword(id, newPassword),
  })
}

export function useAdjustAdminUserPoints() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: AdjustUserPointsInput }) =>
      adjustAdminUserPoints(id, input),
    onSuccess: (_, { id }) => {
      void qc.invalidateQueries({ queryKey: queryKeys.adminUserDetail(id) })
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      void qc.invalidateQueries({ queryKey: ['admin', 'points'] })
    },
  })
}

export function useBulkActionAdminUsers() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: BulkUserActionInput) => bulkActionAdminUsers(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'users'] })
      void qc.invalidateQueries({ queryKey: queryKeys.adminStats() })
    },
  })
}
