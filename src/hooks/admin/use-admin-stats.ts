'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  deleteAdminAttempt,
  deleteAdminChallengeResult,
  forceCloseAdminChallengeRoom,
  getAdminAttemptDetail,
  getAdminStats,
  getRedisHealth,
  importAdminBackup,
  listAdminAttempts,
  listAdminAuditLogs,
  listAdminChallengeResults,
  listAdminChallengeRooms,
  listAdminPoints,
} from '@/lib/api/admin/stats'
import { retryTransient, useIsAuthenticated } from '@/lib/private-query'
import {
  queryKeys,
  type AdminAttemptQueryParams,
  type AdminAuditLogQueryParams,
  type AdminChallengeQueryParams,
  type AdminPointQueryParams,
} from '@/lib/query-keys'
import type { AdminBackupBundle } from '@/schemas/admin-stats'

export function useAdminStats() {
  const enabled = useIsAuthenticated()
  return useQuery({
    queryKey: queryKeys.adminStats(),
    queryFn: getAdminStats,
    enabled,
    retry: retryTransient,
  })
}

export function useRedisHealth() {
  const enabled = useIsAuthenticated()
  return useQuery({
    queryKey: queryKeys.adminRedisHealth(),
    queryFn: getRedisHealth,
    enabled,
    refetchInterval: 60_000,
    retry: retryTransient,
  })
}

export function useAdminAttempts(params?: AdminAttemptQueryParams) {
  const enabled = useIsAuthenticated()
  return useQuery({
    queryKey: queryKeys.adminAttempts(params),
    queryFn: () => listAdminAttempts(params),
    enabled,
    retry: retryTransient,
  })
}

export function useAdminChallengeRooms(params?: AdminChallengeQueryParams) {
  const enabled = useIsAuthenticated()
  return useQuery({
    queryKey: queryKeys.adminChallengeRooms(params),
    queryFn: () => listAdminChallengeRooms(params),
    enabled,
    retry: retryTransient,
  })
}

export function useAdminChallengeResults(params?: AdminChallengeQueryParams) {
  const enabled = useIsAuthenticated()
  return useQuery({
    queryKey: queryKeys.adminChallengeResults(params),
    queryFn: () => listAdminChallengeResults(params),
    enabled,
    retry: retryTransient,
  })
}

export function useAdminPoints(params?: AdminPointQueryParams) {
  const enabled = useIsAuthenticated()
  return useQuery({
    queryKey: queryKeys.adminPoints(params),
    queryFn: () => listAdminPoints(params),
    enabled,
    retry: retryTransient,
  })
}

export function useAdminAttemptDetail(id: string | null) {
  const enabled = useIsAuthenticated()
  return useQuery({
    queryKey: queryKeys.adminAttemptDetail(id ?? ''),
    queryFn: () => getAdminAttemptDetail(id!),
    enabled: enabled && Boolean(id),
    retry: retryTransient,
  })
}

export function useDeleteAdminAttempt() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteAdminAttempt(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'attempts'] })
      void qc.invalidateQueries({ queryKey: queryKeys.adminStats() })
    },
  })
}

export function useForceCloseAdminChallengeRoom() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (code: string) => forceCloseAdminChallengeRoom(code),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'challenges'] })
    },
  })
}

export function useDeleteAdminChallengeResult() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteAdminChallengeResult(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin', 'challenges'] })
      void qc.invalidateQueries({ queryKey: queryKeys.adminStats() })
    },
  })
}

export function useAdminAuditLogs(params?: AdminAuditLogQueryParams) {
  const enabled = useIsAuthenticated()
  return useQuery({
    queryKey: queryKeys.adminAuditLogs(params),
    queryFn: () => listAdminAuditLogs(params),
    enabled,
    retry: retryTransient,
  })
}

export function useImportAdminBackup() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (bundle: Partial<AdminBackupBundle>) => importAdminBackup(bundle),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin'] })
      void qc.invalidateQueries({ queryKey: ['public'] })
    },
  })
}
