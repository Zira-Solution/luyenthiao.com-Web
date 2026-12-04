'use client'

import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'

import { ROUTES } from '@/constants'
import { useExchangeGoogleOAuth } from '@/hooks/use-google-oauth'
import { ApiError } from '@/lib/api-client'
import { hardNavigate } from '@/lib/navigation'
import { safeRedirectPath } from '@/lib/safe-redirect'

export function GoogleCallbackView(): React.ReactElement {
  const t = useTranslations('Auth.Callback')
  const searchParams = useSearchParams()
  const code = searchParams.get('code')?.trim() ?? ''
  const redirectTo = safeRedirectPath(searchParams.get('redirect'))

  const exchange = useExchangeGoogleOAuth()
  const { mutate: exchangeMutate, error } = exchange
  const exchangedCodeRef = useRef<string | null>(null)

  useEffect(() => {
    if (!code || exchangedCodeRef.current === code) return
    exchangedCodeRef.current = code
    exchangeMutate(code, {
      onSuccess: () => {
        hardNavigate(redirectTo)
      },
    })
  }, [code, exchangeMutate, redirectTo])

  const errorMessage = !code
    ? t('missingCode')
    : error instanceof ApiError
      ? error.message
      : error
        ? t('genericError')
        : null

  return (
    <div className="xs:max-w-[360px] xs:p-6 relative w-full max-w-[340px] rounded-[24px] border-2 border-white/90 bg-white/95 p-6 text-center shadow-[0_20px_50px_rgba(20,50,110,0.12)] backdrop-blur-xl sm:max-w-[420px] sm:rounded-[28px] sm:p-8">
      {errorMessage ? (
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <AlertCircle className="h-6 w-6" aria-hidden />
          </div>
          <h2 className="font-heading text-xl font-black text-slate-900 sm:text-2xl">
            {t('errorHeading')}
          </h2>
          <p role="alert" className="text-xs font-medium text-rose-700 sm:text-sm">
            {errorMessage}
          </p>
          <Link
            href={ROUTES.LOGIN}
            className="mt-2 inline-flex items-center gap-2 rounded-2xl bg-sky-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-sky-700 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>{t('backToLogin')}</span>
          </Link>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-100 text-sky-600">
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
          </div>
          <h2 className="font-heading text-xl font-black text-[#6534B5] sm:text-2xl">
            {t('heading')}
          </h2>
          <p className="text-xs font-medium text-slate-500 sm:text-sm">{t('subtitle')}</p>
        </div>
      )}
    </div>
  )
}
