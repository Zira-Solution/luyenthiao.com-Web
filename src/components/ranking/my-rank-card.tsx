'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'

import { useMyRank } from '@/hooks/use-my-rank'
import { formatScore } from '@/lib/utils'
import type { RankingPeriod } from '@/schemas/ranking'
import { useAuthStore } from '@/store/auth-store'

const CARD_CLASS =
  'w-full bg-ranking-table-bg backdrop-blur-sm rounded-[2rem] px-6 py-4 border-3 border-ranking-table-border shadow-[0_15px_30px_rgba(0,0,0,0.4)] mb-6 text-center text-white font-extrabold text-sm md:text-base'

interface MyRankCardProps {
  period: RankingPeriod
}

export function MyRankCard({ period }: MyRankCardProps): React.ReactElement {
  const t = useTranslations('Ranking')
  const status = useAuthStore((state) => state.status)
  if (status === 'idle') return <div className={CARD_CLASS}>{t('myRankLoading')}</div>
  if (status === 'unauthenticated') {
    return (
      <div className={CARD_CLASS}>
        <Link href="/login?redirect=%2Franking" className="text-yellow-400 hover:underline">
          {t('loginToViewRank')}
        </Link>
      </div>
    )
  }
  return <SignedInRank period={period} />
}

function SignedInRank({ period }: MyRankCardProps): React.ReactElement {
  const t = useTranslations('Ranking')
  const { data, isPending, error } = useMyRank(period)
  let content: string
  if (error) content = error instanceof Error ? error.message : t('myRankError')
  else if (isPending || !data) content = t('myRankLoading')
  else
    content = t('myRankSummary', {
      rank: data.rank,
      name: data.fullName,
      points: formatScore(data.totalPoints),
    })
  return <div className={CARD_CLASS}>{content}</div>
}
