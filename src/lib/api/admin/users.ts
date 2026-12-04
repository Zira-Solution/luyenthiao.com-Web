import { parseOrThrow } from '@/lib/api/parse'
import { authFetch } from '@/lib/api-client'
import type { AdminUserQueryParams } from '@/lib/query-keys'
import {
  adminUserDetailSchema,
  adminUserRowSchema,
  pagedAdminUsersSchema,
  type AdjustUserPointsInput,
  type AdminUserDetail,
  type AdminUserRow,
  type BulkCreateAdminUsersInput,
  type BulkCreateAdminUsersResult,
  type BulkUserActionInput,
  type CreateAdminUserInput,
  type PagedAdminUsers,
  type UpdateAdminUserInput,
} from '@/schemas/admin-users'

function buildUsersQuery(params?: AdminUserQueryParams): string {
  const sp = new URLSearchParams()
  if (params?.q?.trim()) sp.set('q', params.q.trim())
  if (params?.role) sp.set('role', params.role)
  if (typeof params?.schoolId === 'number') sp.set('schoolId', String(params.schoolId))
  if (typeof params?.isBanned === 'boolean') sp.set('isBanned', String(params.isBanned))
  sp.set('page', String(params?.page && params.page >= 1 ? params.page : 1))
  sp.set('limit', String(params?.limit && params.limit >= 1 ? params.limit : 20))
  return `?${sp.toString()}`
}

export async function listAdminUsers(params?: AdminUserQueryParams): Promise<PagedAdminUsers> {
  const res = await authFetch<unknown>(`/users${buildUsersQuery(params)}`)
  return parseOrThrow(pagedAdminUsersSchema, res, '/users')
}

export async function getAdminUserDetail(id: number): Promise<AdminUserDetail> {
  const res = await authFetch<unknown>(`/users/${id}`)
  return parseOrThrow(adminUserDetailSchema, res, '/users/:id')
}

export async function updateAdminUser(
  id: number,
  input: UpdateAdminUserInput,
): Promise<AdminUserRow> {
  const res = await authFetch<unknown>(`/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
  return parseOrThrow(adminUserRowSchema, res, '/users/:id')
}

export async function createAdminUser(input: CreateAdminUserInput): Promise<AdminUserRow> {
  const res = await authFetch<unknown>('/users', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  return parseOrThrow(adminUserRowSchema, res, '/users')
}

export async function bulkCreateAdminUsers(
  input: BulkCreateAdminUsersInput,
): Promise<BulkCreateAdminUsersResult> {
  return authFetch<BulkCreateAdminUsersResult>('/users/bulk', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function resetAdminUserPassword(
  id: number,
  newPassword: string,
): Promise<{ message: string }> {
  return authFetch<{ message: string }>(`/users/${id}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ newPassword }),
  })
}

export async function adjustAdminUserPoints(
  id: number,
  input: AdjustUserPointsInput,
): Promise<{ totalPoints: number }> {
  return authFetch<{ totalPoints: number }>(`/users/${id}/points`, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function bulkActionAdminUsers(
  input: BulkUserActionInput,
): Promise<{ updatedCount: number }> {
  return authFetch<{ updatedCount: number }>('/users/bulk-action', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}
