import type { Metadata } from 'next'

import { AdminShell } from '@/components/admin'
import { RequireAdmin, RequireAuth } from '@/components/auth'
import { inter } from '@/lib/admin-font'
import { fetchPublicSiteConfigSsr } from '@/lib/api/public-site-config'

export async function generateMetadata(): Promise<Metadata> {
  const siteConfig = await fetchPublicSiteConfigSsr()
  const cmsLabel = siteConfig.siteInfo.cmsLabel.trim() || siteConfig.siteInfo.siteName
  return {
    title: {
      default: cmsLabel,
      template: `%s | ${cmsLabel}`,
    },
    robots: { index: false, follow: false },
  }
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}): React.ReactElement {
  return (
    <div className={inter.variable}>
      <RequireAuth>
        <RequireAdmin>
          <AdminShell>{children}</AdminShell>
        </RequireAdmin>
      </RequireAuth>
    </div>
  )
}
