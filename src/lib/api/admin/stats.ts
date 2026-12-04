import { parseOrThrow } from '@/lib/api/parse'
import { authFetch } from '@/lib/api-client'
import type {
  AdminAttemptQueryParams,
  AdminAuditLogQueryParams,
  AdminChallengeQueryParams,
  AdminPointQueryParams,
} from '@/lib/query-keys'
import {
  adminAttemptDetailSchema,
  adminStatsSchema,
  pagedAdminAttemptsSchema,
  pagedAdminAuditLogsSchema,
  pagedAdminChallengeResultsSchema,
  pagedAdminChallengeRoomsSchema,
  pagedAdminPointsSchema,
  redisHealthSchema,
  type AdminAttemptDetail,
  type AdminBackupBundle,
  type AdminStats,
  type PagedAdminAttempts,
  type PagedAdminAuditLogs,
  type PagedAdminChallengeResults,
  type PagedAdminChallengeRooms,
  type PagedAdminPoints,
  type RedisHealth,
} from '@/schemas/admin-stats'

function withPagination(sp: URLSearchParams, page?: number, limit?: number): string {
  sp.set('page', String(page && page >= 1 ? page : 1))
  sp.set('limit', String(limit && limit >= 1 ? limit : 20))
  return `?${sp.toString()}`
}

export async function getAdminStats(): Promise<AdminStats> {
  const res = await authFetch<unknown>('/admin/stats')
  return parseOrThrow(adminStatsSchema, res, '/admin/stats')
}

export async function getRedisHealth(): Promise<RedisHealth> {
  const res = await authFetch<unknown>('/health/redis')
  return parseOrThrow(redisHealthSchema, res, '/health/redis')
}

export async function listAdminAttempts(
  params?: AdminAttemptQueryParams,
): Promise<PagedAdminAttempts> {
  const sp = new URLSearchParams()
  if (params?.q?.trim()) sp.set('q', params.q.trim())
  if (params?.level && params.level !== 'all') sp.set('level', params.level)
  if (typeof params?.userId === 'number') sp.set('userId', String(params.userId))
  const res = await authFetch<unknown>(
    `/admin/attempts${withPagination(sp, params?.page, params?.limit)}`,
  )
  return parseOrThrow(pagedAdminAttemptsSchema, res, '/admin/attempts')
}

export async function listAdminChallengeRooms(
  params?: AdminChallengeQueryParams,
): Promise<PagedAdminChallengeRooms> {
  const sp = new URLSearchParams()
  if (params?.status && params.status !== 'all') sp.set('status', params.status)
  if (params?.q?.trim()) sp.set('q', params.q.trim())
  const res = await authFetch<unknown>(
    `/admin/challenges/rooms${withPagination(sp, params?.page, params?.limit)}`,
  )
  return parseOrThrow(pagedAdminChallengeRoomsSchema, res, '/admin/challenges/rooms')
}

export async function listAdminChallengeResults(
  params?: AdminChallengeQueryParams,
): Promise<PagedAdminChallengeResults> {
  const sp = new URLSearchParams()
  if (params?.level && params.level !== 'all') sp.set('level', params.level)
  if (params?.q?.trim()) sp.set('q', params.q.trim())
  const res = await authFetch<unknown>(
    `/admin/challenges/results${withPagination(sp, params?.page, params?.limit)}`,
  )
  return parseOrThrow(pagedAdminChallengeResultsSchema, res, '/admin/challenges/results')
}

export async function listAdminPoints(params?: AdminPointQueryParams): Promise<PagedAdminPoints> {
  const sp = new URLSearchParams()
  if (params?.q?.trim()) sp.set('q', params.q.trim())
  if (params?.source && params.source !== 'all') sp.set('source', params.source)
  if (typeof params?.userId === 'number') sp.set('userId', String(params.userId))
  const res = await authFetch<unknown>(
    `/admin/points${withPagination(sp, params?.page, params?.limit)}`,
  )
  return parseOrThrow(pagedAdminPointsSchema, res, '/admin/points')
}

export async function getAdminAttemptDetail(id: string): Promise<AdminAttemptDetail> {
  const res = await authFetch<unknown>(`/admin/attempts/${encodeURIComponent(id)}`)
  return parseOrThrow(adminAttemptDetailSchema, res, '/admin/attempts/:id')
}

export async function deleteAdminAttempt(id: string): Promise<{ message: string }> {
  return authFetch<{ message: string }>(`/admin/attempts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function forceCloseAdminChallengeRoom(code: string): Promise<{ message: string }> {
  return authFetch<{ message: string }>(
    `/admin/challenges/rooms/${encodeURIComponent(code)}/close`,
    { method: 'POST' },
  )
}

export async function deleteAdminChallengeResult(id: string): Promise<{ message: string }> {
  return authFetch<{ message: string }>(
    `/admin/challenges/results/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )
}

export async function listAdminAuditLogs(
  params?: AdminAuditLogQueryParams,
): Promise<PagedAdminAuditLogs> {
  const sp = new URLSearchParams()
  if (params?.action?.trim()) sp.set('action', params.action.trim())
  if (params?.targetType?.trim()) sp.set('targetType', params.targetType.trim())
  if (params?.q?.trim()) sp.set('q', params.q.trim())
  const res = await authFetch<unknown>(
    `/admin/audit-logs${withPagination(sp, params?.page, params?.limit)}`,
  )
  return parseOrThrow(pagedAdminAuditLogsSchema, res, '/admin/audit-logs')
}

export async function exportAdminBackup(): Promise<AdminBackupBundle> {
  return authFetch<AdminBackupBundle>('/admin/backup/export')
}

export async function importAdminBackup(
  bundle: Partial<AdminBackupBundle>,
): Promise<{ restoredSections: string[] }> {
  return authFetch<{ restoredSections: string[] }>('/admin/backup/import', {
    method: 'POST',
    body: JSON.stringify(bundle),
  })
}
