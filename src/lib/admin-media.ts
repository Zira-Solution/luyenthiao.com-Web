import { useAuthStore } from '@/store/auth-store'

export interface MediaItem {
  name: string
  path: string
  dir: string
  ext: string
}

export type MediaKind = 'image' | 'audio'

export async function fetchMediaLibrary(kind: MediaKind): Promise<MediaItem[]> {
  const token = useAuthStore.getState().accessToken
  const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {}
  const res = await fetch(`/api/admin/media?type=${kind}`, { headers })
  if (!res.ok) throw new Error('Không tải được thư viện media')
  const data = (await res.json()) as { items: MediaItem[] }
  return data.items
}