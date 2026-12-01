'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { getMyProfile, updateMyProfile, uploadAvatarFile } from '@/lib/api/account'
import { retryTransient, useIsAuthenticated } from '@/lib/private-query'
import { queryKeys } from '@/lib/query-keys'
import type { UpdateProfileInput } from '@/schemas/account'
import { useAuthStore } from '@/store/auth-store'

export function useMyProfile() {
  const enabled = useIsAuthenticated()
  return useQuery({
    queryKey: queryKeys.profile(),
    queryFn: getMyProfile,
    enabled,
    retry: retryTransient,
  })
}

export function useUploadAvatar() {
  return useMutation({
    mutationFn: (file: File) => uploadAvatarFile(file),
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => updateMyProfile(input),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.profile(), updated)
      const { accessToken, user, setSession } = useAuthStore.getState()
      if (accessToken && user) {
        setSession(accessToken, {
          ...user,
          fullName: updated.fullName,
          schoolId: updated.schoolId,
          avatar: updated.avatar || undefined,
        })
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.me() })
    },
  })
}
