import { parseOrThrow } from '@/lib/api/parse'
import { authFetch } from '@/lib/api-client'
import { userProfileSchema, type UpdateProfileInput, type UserProfile } from '@/schemas/account'

export async function getMyProfile(): Promise<UserProfile> {
  const res = await authFetch<unknown>('/auth/me')
  return parseOrThrow(userProfileSchema, res, '/auth/me')
}

export async function updateMyProfile(input: UpdateProfileInput): Promise<UserProfile> {
  const res = await authFetch<unknown>('/auth/me', {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
  return parseOrThrow(userProfileSchema, res, '/auth/me')
}
