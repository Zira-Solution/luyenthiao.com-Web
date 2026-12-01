'use client'

import { useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

interface FairyGardenHandle {
  destroy: () => void
  setPaused: (paused: boolean) => void
}

interface FairyGardenEmbedGlobal {
  mountFairyGardenPlanet?: (
    container: HTMLElement,
    options?: {
      assetBase?: string
      paused?: boolean
      onReady?: () => void
    },
  ) => FairyGardenHandle
}

declare global {
  interface Window {
    FairyGardenEmbed?: FairyGardenEmbedGlobal
  }
}

const SCRIPT_SRC = '/planets/fairy_garden/fairy-garden.iife.js'
const ASSET_BASE = '/planets/fairy_garden/assets/'

let scriptPromise: Promise<NonNullable<FairyGardenEmbedGlobal['mountFairyGardenPlanet']>> | null =
  null

function loadFairyGardenEmbed(): Promise<
  NonNullable<FairyGardenEmbedGlobal['mountFairyGardenPlanet']>
> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('SSR'))
  }
  const existingMount = window.FairyGardenEmbed?.mountFairyGardenPlanet
  if (existingMount) {
    return Promise.resolve(existingMount)
  }
  if (scriptPromise) {
    return scriptPromise
  }

  scriptPromise = new Promise((resolve, reject) => {
    const onLoad = () => {
      const mount = window.FairyGardenEmbed?.mountFairyGardenPlanet
      if (mount) {
        resolve(mount)
      } else {
        scriptPromise = null
        reject(new Error('FairyGardenEmbed failed to register'))
      }
    }
    const onError = () => {
      scriptPromise = null
      reject(new Error(`Failed to load ${SCRIPT_SRC}`))
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[data-fairy-garden-embed="1"]`,
    )
    if (existingScript) {
      existingScript.addEventListener('load', onLoad, { once: true })
      existingScript.addEventListener('error', onError, { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = SCRIPT_SRC
    script.async = true
    script.dataset.fairyGardenEmbed = '1'
    script.addEventListener('load', onLoad, { once: true })
    script.addEventListener('error', onError, { once: true })
    document.head.appendChild(script)
  })

  return scriptPromise
}

interface FairyGardenCanvasProps {
  isVisible: boolean
  label: string
  className?: string
  onFallback?: () => void
}

export function FairyGardenCanvas({
  isVisible,
  label,
  className,
  onFallback,
}: FairyGardenCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const handleRef = useRef<FairyGardenHandle | null>(null)
  const [hasLoadedOnce, setHasLoadedOnce] = useState(isVisible)
  const [ready, setReady] = useState(false)

  if (isVisible && !hasLoadedOnce) {
    setHasLoadedOnce(true)
  }

  useEffect(() => {
    if (!hasLoadedOnce) return
    if (typeof window === 'undefined' || typeof ResizeObserver === 'undefined') {
      return
    }
    const host = hostRef.current
    if (!host) return

    let cancelled = false
    let localHandle: FairyGardenHandle | null = null

    loadFairyGardenEmbed()
      .then((mountFn) => {
        if (cancelled || !hostRef.current) return
        localHandle = mountFn(hostRef.current, {
          assetBase: ASSET_BASE,
          paused: !isVisible,
          onReady: () => {
            if (!cancelled) setReady(true)
          },
        })
        handleRef.current = localHandle
      })
      .catch(() => {
        if (!cancelled) {
          onFallback?.()
        }
      })

    return () => {
      cancelled = true
      localHandle?.destroy()
      handleRef.current = null
    }
    // Mount once lazily when first visible; pause state is synced separately below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasLoadedOnce])

  useEffect(() => {
    handleRef.current?.setPaused(!isVisible)
  }, [isVisible])

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={label}
      className={cn(
        'pointer-events-none transition-opacity duration-300 select-none',
        ready ? 'opacity-100' : 'opacity-0',
        className,
      )}
    />
  )
}
