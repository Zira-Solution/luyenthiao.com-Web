import { z } from '@/lib/zod'

export const userProfileSchoolSchema = z.object({
  id: z.number(),
  name: z.string(),
  city: z.string(),
})

export const userProfileSchema = z.object({
  id: z.number(),
  username: z.string(),
  role: z.string(),
  fullName: z.string(),
  email: z.string(),
  schoolId: z.number().nullable(),
  school: userProfileSchoolSchema.nullable(),
  createdAt: z.string(),
})

export type UserProfile = z.output<typeof userProfileSchema>

export interface UpdateProfileInput {
  fullName?: string
  schoolId?: number | null
}
