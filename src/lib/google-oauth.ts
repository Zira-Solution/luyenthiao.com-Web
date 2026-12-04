import { env } from '@/lib/env'
import { safeRedirectPath } from '@/lib/safe-redirect'

export interface GoogleOAuthStartOptions {
  redirect?: string
  from?: 'login' | 'signup'
  origin?: string
}

export function buildGoogleOAuthStartUrl({
  redirect = '/',
  from = 'login',
  origin,
}: GoogleOAuthStartOptions = {}): string {
  const url = new URL(`${env.API_URL}/auth/google`)
  const safeTarget = safeRedirectPath(redirect)
  if (safeTarget && safeTarget !== '/') {
    url.searchParams.set('redirect', safeTarget)
  }
  url.searchParams.set('from', from)
  const resolvedOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '')
  if (resolvedOrigin) {
    url.searchParams.set('origin', resolvedOrigin)
  }
  return url.toString()
}

export type KnownOAuthErrorCode =
  | 'google_not_configured'
  | 'google_unavailable'
  | 'google_cancelled'
  | 'google_email_unverified'
  | 'google_invalid_state'
  | 'google_account_conflict'
  | 'account_banned'
  | 'google_failed'

export const KNOWN_OAUTH_ERROR_CODES = new Set<KnownOAuthErrorCode>([
  'google_not_configured',
  'google_unavailable',
  'google_cancelled',
  'google_email_unverified',
  'google_invalid_state',
  'google_account_conflict',
  'account_banned',
  'google_failed',
])

export function resolveGoogleOAuthErrorMessage(
  code: string | null,
  translate: (key: KnownOAuthErrorCode) => string,
): string | null {
  if (!code) return null
  const key = KNOWN_OAUTH_ERROR_CODES.has(code as KnownOAuthErrorCode)
    ? (code as KnownOAuthErrorCode)
    : 'google_failed'
  return translate(key)
}
