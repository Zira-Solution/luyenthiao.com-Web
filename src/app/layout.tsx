import type { Metadata, Viewport } from 'next'
import { getLocale } from 'next-intl/server'

import { SiteStatusChrome, ThemeProvider } from '@/components/common'
import { fetchPublicSiteConfigSsr } from '@/lib/api/public-site-config'
import { baloo2, nunito } from '@/lib/fonts'
import { parseSiteLocale } from '@/lib/i18n-messages'
import { buildRootMetadata } from '@/lib/site-metadata'
import { AuthProvider } from '@/providers/auth-provider'
import { QueryProvider } from '@/providers/query-provider'

import './globals.css'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export async function generateMetadata(): Promise<Metadata> {
  const siteConfig = await fetchPublicSiteConfigSsr()
  return buildRootMetadata(siteConfig)
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>): Promise<React.ReactElement> {
  const [siteConfig, rawLocale] = await Promise.all([fetchPublicSiteConfigSsr(), getLocale()])
  const locale = parseSiteLocale(rawLocale)

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${baloo2.variable} ${nunito.variable}`}
    >
      <body className="font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          <QueryProvider initialSiteConfig={siteConfig} initialLocale={locale}>
            <AuthProvider>
              <SiteStatusChrome>{children}</SiteStatusChrome>
            </AuthProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
