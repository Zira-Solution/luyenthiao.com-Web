'use client'

import { useTranslations } from 'next-intl'
import type { ReactElement } from 'react'

import { useMyTasks } from '@/hooks/use-tasks'

interface TasksBadgeProps {
  variant?: 'floating' | 'inline'
}

/** Claimable-task counter badge; renders nothing for guests or when 0 tasks are claimable. */
export function TasksBadge({ variant = 'floating' }: TasksBadgeProps): ReactElement | null {
  const t = useTranslations('Topbar')
  const { data: tasks } = useMyTasks()
  const count = (tasks ?? []).filter((t) => t.done && !t.claimed).length
  if (count <= 0) return null
  const text = count > 9 ? '9+' : count
  const label = t('claimableTasksAria', { count })

  if (variant === 'inline') {
    return (
      <span
        role="status"
        aria-label={label}
        className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white"
      >
        {text}
      </span>
    )
  }

  return (
    <span
      role="status"
      aria-label={label}
      className="flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-rose-500 px-1 text-[8px] leading-none font-black text-white shadow-xs"
    >
      {text}
    </span>
  )
}
