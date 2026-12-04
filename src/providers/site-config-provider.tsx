'use client'

import { useQuery } from '@tanstack/react-query'
import { NextIntlClientProvider } from 'next-intl'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { CLIENT_MESSAGES, LOCALE_COOKIE_NAME } from '@/lib/i18n-messages'
import { queryKeys } from '@/lib/query-keys'
import {
  applySiteTextOverrides,
  fetchPublicSiteConfigClient,
  resolveMapText,
  resolveSiteAsset,
  sanitizeHexColor,
  type SiteLanguage,
} from '@/lib/site-config'
import type { AdminSiteConfig } from '@/schemas/admin-site-config'

const LANG_STORAGE_KEY = 'lta.site.lang'

interface SiteConfigContextValue {
  config: AdminSiteConfig
  language: SiteLanguage
  setLanguage: (lang: SiteLanguage) => void
  resolveAsset: (
    configured: string | undefined,
    defaultPlaceholder: string,
    preferredAsset?: string,
  ) => string
  mapText: (key: string, vars?: Record<string, string | number>) => string
}

const DEFAULT_CONTEXT: SiteConfigContextValue = {
  config: DEFAULT_SITE_CONFIG_CLIENT,
  language: DEFAULT_SITE_CONFIG_CLIENT.defaultLanguage,
  setLanguage: () => {},
  resolveAsset: resolveSiteAsset,
  mapText: (key, vars) =>
    resolveMapText(
      DEFAULT_SITE_CONFIG_CLIENT,
      key,
      DEFAULT_SITE_CONFIG_CLIENT.defaultLanguage,
      vars,
    ),
}

const SiteConfigContext = createContext<SiteConfigContextValue>(DEFAULT_CONTEXT)

function readStoredLanguage(): SiteLanguage | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY)
    return raw === 'vi' || raw === 'en' ? raw : null
  } catch {
    return null
  }
}

function readCookieLanguage(): SiteLanguage | null {
  if (typeof document === 'undefined') return null
  const hit = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${LOCALE_COOKIE_NAME}=`))
  if (!hit) return null
  const val = hit.split('=')[1]
  return val === 'vi' || val === 'en' ? val : null
}

function persistLanguagePreference(next: SiteLanguage): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next)
    } catch {
      // ignore storage restrictions
    }
  }
  if (typeof document !== 'undefined') {
    document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; SameSite=Lax`
    document.documentElement.lang = next
  }
}

export function SiteConfigProvider({
  children,
  initialData,
  initialLocale,
}: {
  children: React.ReactNode
  initialData?: AdminSiteConfig
  initialLocale?: SiteLanguage
}): React.ReactElement {
  const { data } = useQuery({
    queryKey: queryKeys.publicSiteConfig(),
    queryFn: fetchPublicSiteConfigClient,
    initialData,
    staleTime: 5 * 60_000,
    retry: 1,
  })

  const config = data ?? DEFAULT_SITE_CONFIG_CLIENT
  const [overrideLang, setOverrideLang] = useState<SiteLanguage | null>(
    () => initialLocale ?? null,
  )

  useEffect(() => {
    if (overrideLang) return
    const fromCookie = readCookieLanguage()
    const fromStorage = readStoredLanguage()
    const restored = fromCookie ?? fromStorage
    if (restored) {
      // Sync saved browser language preference when SSR had no NEXT_LOCALE cookie
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate client language preference once on mount
      setOverrideLang(restored)
      persistLanguagePreference(restored)
    }
  }, [overrideLang])

  const language: SiteLanguage = overrideLang ?? config.defaultLanguage ?? 'vi'

  useEffect(() => {
    if (typeof document === 'undefined') return
    document.documentElement.lang = language
    document.documentElement.style.setProperty(
      '--brand-primary',
      sanitizeHexColor(config.theme.primaryColor, '#6534b5'),
    )
    document.documentElement.style.setProperty(
      '--brand-accent',
      sanitizeHexColor(config.theme.accentColor, '#f59e0b'),
    )
  }, [language, config.theme.primaryColor, config.theme.accentColor])

  const mergedMessages = useMemo(
    () => applySiteTextOverrides(CLIENT_MESSAGES[language], config.textOverrides, language),
    [language, config.textOverrides],
  )

  const setLanguage = useCallback((next: SiteLanguage) => {
    setOverrideLang(next)
    persistLanguagePreference(next)
  }, [])

  const value = useMemo<SiteConfigContextValue>(
    () => ({
      config,
      language,
      setLanguage,
      resolveAsset: resolveSiteAsset,
      mapText: (key, vars) => resolveMapText(config, key, language, vars),
    }),
    [config, language, setLanguage],
  )

  return (
    <SiteConfigContext.Provider value={value}>
      <NextIntlClientProvider
        locale={language}
        messages={mergedMessages}
        timeZone="Asia/Ho_Chi_Minh"
      >
        {children}
      </NextIntlClientProvider>
    </SiteConfigContext.Provider>
  )
}

export function useSiteConfig(): SiteConfigContextValue {
  return useContext(SiteConfigContext)
}
