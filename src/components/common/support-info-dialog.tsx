'use client'

import { Clock, Globe, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactElement } from 'react'

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui'
import { safeExternalUrl, toTelHref } from '@/lib/site-config'
import { useSiteConfig } from '@/providers/site-config-provider'

export interface SupportInfoDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SupportInfoDialog({ open, onOpenChange }: SupportInfoDialogProps): ReactElement {
  const t = useTranslations('Support')
  const { config } = useSiteConfig()
  const { contact, siteInfo, globalAssets } = config
  const logoSrc = safeExternalUrl(globalAssets.logo)
  const telHref = toTelHref(contact.hotline)
  const zaloHref = safeExternalUrl(contact.zaloUrl)
  const facebookHref = safeExternalUrl(contact.facebookUrl)
  const hasContactItem = Boolean(
    telHref ||
    zaloHref ||
    contact.email.trim() ||
    facebookHref ||
    contact.address.trim() ||
    contact.supportHours.trim(),
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="admin-theme max-w-md border-slate-200 bg-white text-slate-900">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 text-slate-900">
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={siteInfo.siteName}
                className="size-8 rounded-lg object-contain"
              />
            ) : null}
            <span>{t('dialogTitle', { siteName: siteInfo.siteName })}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-2.5 text-sm text-slate-700">
          {siteInfo.tagline && (
            <p className="text-xs font-medium text-slate-500">{siteInfo.tagline}</p>
          )}

          {telHref && (
            <a
              href={telHref}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-900 transition hover:bg-slate-100"
            >
              <Phone className="size-4 shrink-0 text-sky-600" aria-hidden="true" />
              <span>Hotline: {contact.hotline}</span>
            </a>
          )}

          {zaloHref && (
            <a
              href={zaloHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-900 transition hover:bg-slate-100"
            >
              <MessageCircle className="size-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span className="truncate">Chat Zalo: {zaloHref}</span>
            </a>
          )}

          {contact.email.trim() && (
            <a
              href={`mailto:${contact.email.trim()}`}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-800 transition hover:bg-slate-100"
            >
              <Mail className="size-4 shrink-0 text-indigo-600" aria-hidden="true" />
              <span className="truncate">{contact.email.trim()}</span>
            </a>
          )}

          {facebookHref && (
            <a
              href={facebookHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-800 transition hover:bg-slate-100"
            >
              <Globe className="size-4 shrink-0 text-blue-600" aria-hidden="true" />
              <span className="truncate">Fanpage: {facebookHref}</span>
            </a>
          )}

          {contact.address.trim() && (
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>{contact.address.trim()}</span>
            </div>
          )}

          {contact.supportHours.trim() && (
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <Clock className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>{contact.supportHours.trim()}</span>
            </div>
          )}

          {!hasContactItem && (
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
              {t('emptyChannels')}
            </p>
          )}

          {siteInfo.copyright && (
            <p className="border-t border-slate-200 pt-2 text-center text-xs text-slate-500">
              {siteInfo.copyright}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
