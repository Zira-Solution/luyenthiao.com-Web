import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { ChallengeResultView } from '@/components/challenges'
import { fetchPageSiteMetadata } from '@/lib/site-metadata'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const [{ id }, t] = await Promise.all([params, getTranslations('Meta')])
  return fetchPageSiteMetadata({
    title: t('challengeResultTitle'),
    description: t('challengeResultDescription', { siteName: '{siteName}' }),
    keywords: ['kết quả đấu trường', 'bảng xếp hạng'],
    canonical: `/challenges/result/${id}`,
    robots: { index: false, follow: false },
  })
}

export default async function ChallengeResultPage({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<React.ReactElement> {
  const { id } = await params
  return <ChallengeResultView id={id} />
}
