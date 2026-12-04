'use client'

import { useTranslations } from 'next-intl'

import { useUnreadCount } from '@/hooks/use-notifications'

interface UnreadBadgeProps {
  variant?: 'floating' | 'inline'
}

/** Unread-notification counter for the bell. Guests have no data (the query is disabled), so it renders nothing. */
export function UnreadBadge({ variant = 'floating' }: UnreadBadgeProps): React.ReactElement | null {
  const t = useTranslations('Topbar')
  const { data: count } = useUnreadCount()
  if (!count || count <= 0) return null
  const label = t('unreadAria', { count })
  const text = count > 9 ? '9+' : count

  if (variant === 'inline') {
    return (
      <span
        role="status"
        aria-label={label}
        className="flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] leading-none font-black text-white"
      >
        {text}
      </span>
    )
  }

  return (
    <span
      role="status"
      aria-label={label}
      className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border border-white bg-red-500 px-1 text-[9px] leading-none font-black text-white"
    >
      {text}
    </span>
  )
}
