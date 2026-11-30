'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { ROUTES } from '@/constants'

export function NotFoundView(): React.ReactElement {
  const t = useTranslations('NotFound')
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="max-w-md text-center">
        <h2 className="mb-4 text-6xl font-bold">404</h2>
        <p className="text-muted-foreground mb-8 text-xl">{t('description')}</p>
        <Link
          href={ROUTES.HOME}
          className="bg-primary text-primary-foreground hover:bg-primary/80 inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium"
        >
          {t('backHome')}
        </Link>
      </div>
    </div>
  )
}
