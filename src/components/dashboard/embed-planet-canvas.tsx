'use client'

import { useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

interface EmbedHandle {
  destroy: () => void
  setPaused: (paused: boolean) => void
}

type MountEmbed = (
  container: HTMLElement,
  options: { assetBase: string; paused: boolean; onReady: () => void; onError: () => void },
) => EmbedHandle

/** Prebuilt planet bundles under public/planets, each exposing one global with a mount function. */
const EMBEDS = {
  music: {
    script: '/planets/music_planet/music-planet.iife.js',
    assetBase: '/planets/music_planet/assets/',
    globalName: 'MusicPlanetEmbed',
    mountName: 'mountMusicPlanet',
  },
  clock: {
    script: '/planets/clock_kingdom/clock-planet.iife.js',
    assetBase: '/planets/clock_kingdom/assets/',
    globalName: 'ClockPlanetEmbed',
    mountName: 'mountClockPlanet',
  },
  toy: {
    script: '/planets/toy_planet/toy-planet.iife.js',
    assetBase: '/planets/toy_planet/assets/',
    globalName: 'ToyPlanetEmbed',
    mountName: 'mountToyPlanet',
  },
} as const

export type PlanetEmbedKind = keyof typeof EMBEDS

const scriptPromises: Partial<Record<PlanetEmbedKind, Promise<MountEmbed>>> = {}

function readMount(kind: PlanetEmbedKind): MountEmbed | undefined {
  const { globalName, mountName } = EMBEDS[kind]
  const globals = window as unknown as Record<string, Record<string, MountEmbed> | undefined>
  return globals[globalName]?.[mountName]
}

function loadEmbed(kind: PlanetEmbedKind): Promise<MountEmbed> {
  const loaded = readMount(kind)
  if (loaded) return Promise.resolve(loaded)

  scriptPromises[kind] ??= new Promise((resolve, reject) => {
    const { script: src } = EMBEDS[kind]
    const script = document.createElement('script')
    const fail = (): void => {
      delete scriptPromises[kind]
      script.remove()
      reject(new Error(`Failed to load ${src}`))
    }
    script.src = src
    script.async = true
    script.addEventListener(
      'load',
      () => {
        const mount = readMount(kind)
        if (mount) resolve(mount)
        else fail()
      },
      { once: true },
    )
    script.addEventListener('error', fail, { once: true })
    document.head.appendChild(script)
  })

  return scriptPromises[kind]
}

interface EmbedPlanetCanvasProps {
  kind: PlanetEmbedKind
  isVisible: boolean
  label: string
  className?: string
  onFallback?: () => void
}

export function EmbedPlanetCanvas({
  kind,
  isVisible,
  label,
  className,
  onFallback,
}: EmbedPlanetCanvasProps): React.ReactElement {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const handleRef = useRef<EmbedHandle | null>(null)
  const pausedRef = useRef(!isVisible)
  const [hasLoadedOnce, setHasLoadedOnce] = useState(isVisible)
  const [ready, setReady] = useState(false)

  if (isVisible && !hasLoadedOnce) {
    setHasLoadedOnce(true)
  }

  useEffect(() => {
    pausedRef.current = !isVisible
    handleRef.current?.setPaused(!isVisible)
  }, [isVisible])

  useEffect(() => {
    const host = hostRef.current
    if (!hasLoadedOnce || !host || typeof ResizeObserver === 'undefined') return

    let cancelled = false
    const fallback = (): void => {
      if (!cancelled) onFallback?.()
    }

    loadEmbed(kind)
      .then((mount) => {
        if (cancelled) return
        handleRef.current = mount(host, {
          assetBase: EMBEDS[kind].assetBase,
          paused: pausedRef.current,
          onReady: () => {
            if (!cancelled) setReady(true)
          },
          onError: fallback,
        })
      })
      // WebGL unavailable throws inside mount() and lands here too
      .catch(fallback)

    return () => {
      cancelled = true
      handleRef.current?.destroy()
      handleRef.current = null
    }
    // Mount once lazily when first visible; pause state is synced separately above
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasLoadedOnce])

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={label}
      data-planet-canvas={kind}
      className={cn(
        'pointer-events-none transition-opacity duration-300 select-none',
        ready ? 'opacity-100' : 'opacity-0',
        className,
      )}
    />
  )
}
