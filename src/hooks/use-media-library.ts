'use client'

import { useQuery } from '@tanstack/react-query'

import { fetchMediaLibrary, type MediaKind } from '@/lib/admin-media'
import { retryTransient, useIsAuthenticated } from '@/lib/private-query'

export function useMediaLibrary(kind: MediaKind) {
  const enabled = useIsAuthenticated()
  return useQuery({
    queryKey: ['admin-media', kind],
    queryFn: () => fetchMediaLibrary(kind),
    enabled,
    retry: retryTransient,
    staleTime: 5 * 60_000,
  })
}