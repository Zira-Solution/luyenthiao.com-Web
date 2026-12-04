import type { Metadata } from 'next'

import { RankingView } from '@/components/ranking'
import { ROUTES } from '@/constants'
import { getPublicSchools, getStudentRanking } from '@/lib/api/public'
import { parseRankingQuery } from '@/lib/ranking-params'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export const dynamic = 'force-dynamic'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Bảng xếp hạng',
    description: 'Xem thứ hạng học viên theo tuần, tháng và mọi thời gian.',
    keywords: ['bảng xếp hạng', 'xếp hạng học viên', 'luyện thi tiếng Anh'],
    canonical: ROUTES.RANKING,
  })
}

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function RankingPage({
  searchParams,
}: PageProps): Promise<React.ReactElement> {
  const query = parseRankingQuery(await searchParams)
  const [ranking, schools] = await Promise.all([getStudentRanking(query), getPublicSchools()])
  return <RankingView query={query} ranking={ranking} schools={schools.ok ? schools.data : []} />
}
