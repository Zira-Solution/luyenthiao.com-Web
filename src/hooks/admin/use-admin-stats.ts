'use client'

import { useQuery } from '@tanstack/react-query'

import {
  getAdminStats,
  getRedisHealth,
  listAdminAttempts,
  listAdminChallengeResults,
  listAdminChallengeRooms,
  listAdminPoints,
} from '@/lib/api/admin/stats'
import { retryTransient, useIsAuthenticated } from '@/lib/private-query'
import {
  queryKeys,
  type AdminAttemptQueryParams,
  type AdminChallengeQueryParams,
  type AdminPointQueryParams,
} from '@/lib/query-keys'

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
