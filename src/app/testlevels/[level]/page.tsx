import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { LevelHeader, LevelMap } from '@/components/testlevels'
import { getPlanets, getPublicExams } from '@/lib/api/public'
import { fetchPublicSiteConfigSsr } from '@/lib/api/public-site-config'
import { LEVEL_OPTIONS, levelLabel } from '@/lib/level-label'
import { buildPageMetadata } from '@/lib/site-metadata'
import { ADVENTURE_WORLDS } from '@/schemas/planet'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ level: string }>
}

const DEFAULT_MAP_BG = '/clone-assets/exam/bg-map.73c46437.jpg'
const DEFAULT_MOBILE_BG = '/clone-assets/exam/bg-back-m.1d28391b.webp'

const KNOWN_LEVEL_SLUGS = new Set([
  ...LEVEL_OPTIONS.map((o) => o.value),
  ...ADVENTURE_WORLDS.map((w) => w.slug),
])

async function resolveLevelData(level: string) {
  const [planetsRes, examsRes] = await Promise.all([getPlanets(), getPublicExams(level)])
  const remotePlanet = planetsRes.ok ? planetsRes.data.find((p) => p.slug === level) : undefined
  const isKnownFallback = KNOWN_LEVEL_SLUGS.has(level)

  if (!remotePlanet && !isKnownFallback) {
    return null
  }

  const fallbackLabel = levelLabel(level)
  const name = remotePlanet?.name || (fallbackLabel !== level ? fallbackLabel : level.toUpperCase())
  const total = remotePlanet?.mapTotal ?? 200
  const mapBackground = remotePlanet?.mapBackground || DEFAULT_MAP_BG
  const exams = examsRes.ok ? examsRes.data : undefined

  return {
    exams,
    mapData: {
      name,
      total: Math.max(total, exams?.length ?? 0),
      unlocked: exams ? exams.length : 0,
      mapBackground,
      mobileBackground: DEFAULT_MOBILE_BG,
    },
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { level } = await params
  const [resolved, siteConfig] = await Promise.all([
    resolveLevelData(level),
    fetchPublicSiteConfigSsr(),
  ])

  if (!resolved) {
    return buildPageMetadata(siteConfig, {
      title: 'Không tìm thấy cấp độ',
      description: 'Cấp độ học không tồn tại.',
      keywords: ['tieng anh', 'luyen thi', '{siteName}'],
      canonical: `/testlevels/${level}`,
    })
  }

  const { mapData } = resolved
  const pageMeta = buildPageMetadata(siteConfig, {
    title: `${mapData.name} - Luyện thi`,
    description: `Chọn thử thách cho bộ đề ${mapData.name} tại {siteName}`,
    keywords: ['tieng anh', 'luyen thi', level, mapData.name.toLowerCase(), '{siteName}'],
    canonical: `/testlevels/${level}`,
  })
  return {
    ...pageMeta,
    openGraph: {
      ...pageMeta.openGraph,
      images: [
        {
          url: mapData.mapBackground,
          width: 1200,
          height: 630,
          alt: `${mapData.name} map`,
        },
      ],
    },
  }
}

export default async function TestLevelsPage({ params }: PageProps): Promise<React.ReactElement> {
  const { level } = await params
  const resolved = await resolveLevelData(level)

  if (!resolved) notFound()

  const { mapData, exams } = resolved
  const speakingExamId = exams?.find((e) => e.skills.includes('speaking'))?.id

  return (
    <main className="bg-page-bg relative min-h-screen w-full overflow-x-hidden">
      <LevelHeader
        levelName={mapData.name}
        examIds={exams?.map((e) => e.id)}
        speakingExamId={speakingExamId}
      />
      {exams && exams.length === 0 && (
        <div className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-amber-300/60 bg-slate-900/85 px-4 py-2.5 text-xs font-bold text-white shadow-xl backdrop-blur">
          <span>Hành tinh này chưa có đề chính thức —</span>
          <Link
            href="/check-point/demo"
            className="rounded-xl bg-amber-400 px-3 py-1 text-slate-950 transition hover:bg-amber-300"
          >
            Thử Đề Demo
          </Link>
        </div>
      )}
      <LevelMap level={mapData} exams={exams} levelSlug={level} />
    </main>
  )
}
