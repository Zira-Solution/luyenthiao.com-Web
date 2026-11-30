import { parseOrThrow } from '@/lib/api/parse'
import { authFetch } from '@/lib/api-client'
import { env } from '@/lib/env'
import { mergeSiteConfig } from '@/lib/site-config'
import { siteConfigSchema, type AdminSiteConfig } from '@/schemas/admin-site-config'
import { useAuthStore } from '@/store/auth-store'

export async function getAdminSiteConfig(): Promise<AdminSiteConfig> {
  const response = await fetch(`${env.API_URL}/site-config/public`, {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  })
  if (!response.ok) {
    throw new Error(`Không tải được cấu hình trang chủ (HTTP ${response.status}).`)
  }
  const json: unknown = await response.json()
  return mergeSiteConfig(parseOrThrow(siteConfigSchema, json, '/site-config/public'))
}

export async function saveAdminSiteConfig(input: AdminSiteConfig): Promise<AdminSiteConfig> {
  await authFetch<unknown>('/site-config', {
    method: 'PUT',
    body: JSON.stringify(input),
  })
  if (typeof window !== 'undefined') {
    const token = useAuthStore.getState().accessToken
    if (token) {
      await fetch('/api/admin/site-config/revalidate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined)
    }
  }
  return input
}
