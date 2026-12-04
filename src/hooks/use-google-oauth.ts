'use client'

import { useMutation } from '@tanstack/react-query'

import { apiFetch } from '@/lib/api-client'
import { useAuthStore } from '@/store/auth-store'
import type { AuthResponse } from '@/types/auth'

export function useExchangeGoogleOAuth() {
  const setSession = useAuthStore((state) => state.setSession)

  return useMutation({
    mutationFn: (code: string) =>
      apiFetch<AuthResponse>('/auth/google/exchange', {
        method: 'POST',
        body: JSON.stringify({ code }),
      }),
    onSuccess: (data) => {
      setSession(data.accessToken, data.user)
    },
  })
}
