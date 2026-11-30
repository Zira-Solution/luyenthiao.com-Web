import type { SiteLanguage } from '@/lib/site-config'
import enMessages from '@/messages/en.json'
import viMessages from '@/messages/vi.json'

export const CLIENT_MESSAGES: Record<SiteLanguage, typeof viMessages> = {
  vi: viMessages,
  en: enMessages,
}

export const SUPPORTED_LOCALES: readonly SiteLanguage[] = ['vi', 'en']
export const LOCALE_COOKIE_NAME = 'NEXT_LOCALE'

export function parseSiteLocale(raw: string | undefined | null): SiteLanguage {
  return raw === 'en' ? 'en' : 'vi'
}
