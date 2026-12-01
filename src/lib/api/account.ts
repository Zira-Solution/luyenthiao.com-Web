import { parseOrThrow } from '@/lib/api/parse'
import { authFetch } from '@/lib/api-client'
import { userProfileSchema, type UpdateProfileInput, type UserProfile } from '@/schemas/account'
import { uploadRecordingResultSchema } from '@/schemas/student-exam'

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

export async function uploadAvatarFile(file: File): Promise<{ url: string }> {
  const form = new FormData()
  form.append('file', file, file.name || 'avatar.png')
  const res = await authFetch<unknown>('/uploads/avatar', {
    method: 'POST',
    body: form,
  })
  return parseOrThrow(uploadRecordingResultSchema, res, '/uploads/avatar')
}
