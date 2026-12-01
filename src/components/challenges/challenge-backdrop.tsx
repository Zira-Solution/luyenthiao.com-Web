'use client'

import Image from 'next/image'
import type { ReactElement } from 'react'

import { DEFAULT_SITE_CONFIG_CLIENT } from '@/components/admin/site-config/site-config-defaults'
import { resolveOptionalSiteAsset } from '@/lib/site-config'
import { useSiteConfig } from '@/providers/site-config-provider'

interface ChallengeCustomBackdropProps {
  assetKey: 'background' | 'resultBackground'
}

/** Renders an optional custom arena backdrop image when configured by Admin in SiteConfig. */
export function ChallengeCustomBackdrop({
  assetKey,
}: ChallengeCustomBackdropProps): ReactElement | null {
  const { config } = useSiteConfig()
  const src = resolveOptionalSiteAsset(
    config.challengeAssets[assetKey],
    DEFAULT_SITE_CONFIG_CLIENT.challengeAssets[assetKey] ?? '',
  )
  if (!src) return null

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <Image
        src={src}
        alt=""
        fill
        unoptimized
        sizes="100vw"
        aria-hidden="true"
        className="object-cover opacity-35"
      />
    </div>
  )
}
