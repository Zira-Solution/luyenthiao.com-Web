import { z } from '@/lib/zod'

export const userProfileSchoolSchema = z.object({
  id: z.number(),
  name: z.string(),
  city: z.string(),
})

export const PRESET_AVATARS: readonly { id: string; label: string; src: string }[] = [
  { id: 'candy', label: 'Kẹo Ngọt', src: '/assets/planets/planet_candy_wonderland.webp' },
  { id: 'coral', label: 'San Hô', src: '/assets/planets/planet_coral_wonderland.webp' },
  { id: 'frosty', label: 'Băng Giá', src: '/assets/planets/planet_frosty_wonderland.webp' },
  { id: 'oasis', label: 'Ốc Đảo', src: '/assets/planets/planet_time_oasis.webp' },
  {
    id: 'garden',
    label: 'Khu Vườn',
    src: '/assets/learning-garden/island/garden_island_diorama.webp',
  },
  { id: 'melody', label: 'Giai Điệu', src: '/assets/planets/planet_melody_island.webp' },
]

export const userProfileSchema = z.object({
  id: z.number(),
  username: z.string(),
  role: z.string(),
  fullName: z.string(),
  email: z.string(),
  avatar: z.string().optional().default(''),
  schoolId: z.number().nullable(),
  school: userProfileSchoolSchema.nullable(),
  hasPassword: z.boolean().optional().default(true),
  googleLinked: z.boolean().optional().default(false),
  emailVerified: z.boolean().optional().default(false),
  createdAt: z.string(),
})

export type UserProfile = z.output<typeof userProfileSchema>

export interface UpdateProfileInput {
  fullName?: string
  schoolId?: number | null
  avatar?: string
}

export interface RequestEmailVerificationInput {
  email?: string
  currentPassword?: string
}
