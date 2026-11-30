import type { Metadata } from 'next'

import { SkillExamListView } from '@/components/exam'
import { ROUTES } from '@/constants'
import { getPlanets, getPublicExams } from '@/lib/api/public'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'
import fixturePlanets from '@/schemas/__fixtures__/planets.json'
import { toPlanets } from '@/schemas/planet'

export const dynamic = 'force-dynamic'

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: 'Đề Thi Writing',
    description: 'Danh sách bài thi luyện kỹ năng Writing theo từng cấp độ trên {siteName}.',
    canonical: ROUTES.WRITE,
  })
}

export default async function WriteDirectoryPage(): Promise<React.ReactElement> {
  const [examsRes, planetsRes] = await Promise.all([
    getPublicExams(undefined, 'writing'),
    getPlanets(),
  ])
  const exams = examsRes.ok ? examsRes.data : null
  const planets = planetsRes.ok ? planetsRes.data : toPlanets(fixturePlanets)

  return <SkillExamListView skill="writing" exams={exams} planets={planets} />
}
