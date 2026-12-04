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

const REVALIDATE_WARNING = Symbol('revalidateWarning')

export function getSiteConfigRevalidateWarning(value: unknown): string | null {
  if (!value || typeof value !== 'object') return null
  const warning = (value as Record<symbol, unknown>)[REVALIDATE_WARNING]
  return typeof warning === 'string' && warning.length > 0 ? warning : null
}

export async function saveAdminSiteConfig(input: AdminSiteConfig): Promise<AdminSiteConfig> {
  await authFetch<unknown>('/site-config', {
    method: 'PUT',
    body: JSON.stringify(input),
  })
  let revalidateWarning: string | null = null
  if (typeof window !== 'undefined') {
    const token = useAuthStore.getState().accessToken
    if (token) {
      try {
        const res = await fetch('/api/admin/site-config/revalidate', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) {
          revalidateWarning = `HTTP ${res.status}`
        }
      } catch (err) {
        revalidateWarning = err instanceof Error ? err.message : 'Lỗi kết nối'
      }
    }
  }
  if (!revalidateWarning) return input
  const copy = { ...input }
  Object.defineProperty(copy, REVALIDATE_WARNING, {
    value: revalidateWarning,
    enumerable: false,
  })
  return copy
}
