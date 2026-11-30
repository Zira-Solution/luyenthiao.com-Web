'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { KeyboardEvent, ReactElement } from 'react'

import { ROUTES } from '@/constants'
import { useMyRank } from '@/hooks/use-my-rank'
import { formatScore } from '@/lib/utils'
import { useAuthStore } from '@/store/auth-store'

interface NavCounterCardProps {
  iconSrc: string
  iconAlt: string
  label: string
  value: number | string
  onClick: () => void
}

function NavCounterCard({
  iconSrc,
  iconAlt,
  label,
  value,
  onClick,
}: NavCounterCardProps): ReactElement {
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onClick()
    }
  }

  return (
    <div
      onClick={onClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`${label}: ${value}`}
      className="group relative flex h-[38px] min-w-[76px] shrink-0 cursor-pointer items-center justify-between gap-1.5 rounded-[12px] border-[2px] border-[#8e6fd8] bg-gradient-to-b from-[#ffffff] via-[#f7f4ff] to-[#ebe5fb] px-2 shadow-[0_3.5px_0_#5a379e,0_5px_8px_rgba(90,55,158,0.22),inset_0_1.5px_2px_rgba(255,255,255,0.95),inset_0_-1.5px_2px_rgba(142,111,216,0.18)] transition-all duration-200 select-none hover:-translate-y-0.5 hover:shadow-[0_4.5px_0_#5a379e,0_7px_10px_rgba(90,55,158,0.28)] hover:brightness-105 active:translate-y-[1px] active:shadow-[0_2px_0_#5a379e] sm:h-[40px] sm:min-w-[84px] sm:gap-2 sm:rounded-[14px] sm:px-2.5 md:rounded-[16px] md:px-3 lg:rounded-[18px] xl:h-[44px] xl:min-w-[96px] 2xl:h-[48px] 2xl:min-w-[110px]"
    >
      <img
        src={iconSrc}
        alt={iconAlt}
        className="h-[30px] w-[30px] object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)] transition-transform group-hover:scale-105 sm:h-[34px] sm:w-[34px] md:h-[38px] md:w-[38px] lg:h-[42px] lg:w-[42px] xl:h-[45px] xl:w-[45px] 2xl:h-[48px] 2xl:w-[48px]"
      />
      <div className="flex flex-col items-end justify-center pr-0.5 leading-none">
        <span className="font-heading text-[6px] font-black tracking-wider whitespace-nowrap text-[#63459c] uppercase sm:text-[6.5px] md:text-[7px] lg:text-[7.5px] 2xl:text-[8px]">
          {label}
        </span>
        <span className="font-heading mt-0.5 text-[11px] font-black text-[#381a6c] sm:text-[12px] md:text-[13px] lg:text-[13.5px] 2xl:text-[14px]">
          {value}
        </span>
      </div>
    </div>
  )
}

function useLiveRankStats() {
  const status = useAuthStore((s) => s.status)
  const { data } = useMyRank('all')
  const authed = status === 'authenticated'
  return {
    coinsText: authed && data ? formatScore(data.totalPoints) : 0,
    rankText: authed && data && data.rank > 0 ? `#${data.rank}` : '—',
  }
}

export function NavCoinCard(): ReactElement {
  const router = useRouter()
  const t = useTranslations('NavStats')
  const { coinsText } = useLiveRankStats()
  return (
    <NavCounterCard
      iconSrc="/assets/topbar/ic_coin_3d.webp"
      iconAlt="Coin"
      label={t('coinLabel')}
      value={coinsText}
      onClick={() => router.push(ROUTES.RANKING)}
    />
  )
}

export function NavRankCard(): ReactElement {
  const router = useRouter()
  const t = useTranslations('NavStats')
  const { rankText } = useLiveRankStats()
  return (
    <NavCounterCard
      iconSrc="/assets/topbar/ic_trophy_3d.webp"
      iconAlt={t('rankAlt')}
      label={t('rankLabel')}
      value={rankText}
      onClick={() => router.push(ROUTES.RANKING)}
    />
  )
}
