'use client'

import {
  AlertCircle,
  Award,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  Cloud,
  Database,
  FileWarning,
  HardDrive,
  Mail,
  Sparkles,
} from 'lucide-react'
import type { ReactElement } from 'react'

import { levelLabel } from '@/lib/level-label'
import { cn } from '@/lib/utils'
import type {
  AdminAnalytics,
  AdminSystemHealth,
  DailyActivityPoint,
} from '@/schemas/admin-stats'

function HealthDot({ tone }: { tone: 'ok' | 'warn' | 'error' }): ReactElement {
  return (
    <span
      className={cn(
        'size-2 shrink-0 rounded-full',
        tone === 'ok' && 'bg-emerald-500',
        tone === 'warn' && 'bg-amber-500',
        tone === 'error' && 'bg-rose-500',
      )}
      aria-hidden="true"
    />
  )
}

export function SystemHealthPanel({
  health,
  isLoading,
}: {
  health?: AdminSystemHealth
  isLoading: boolean
}): ReactElement {
  if (isLoading && !health) {
    return (
      <div className="mt-4 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-xs text-slate-500 shadow-xs">
        Đang kiểm tra trạng thái dịch vụ (MySQL, Redis, SMTP, R2, AI)...
      </div>
    )
  }
  if (!health) return <></>

  const cards = [
    {
      label: 'MySQL Database',
      icon: Database,
      tone: health.database.status === 'ok' ? ('ok' as const) : ('error' as const),
      detail:
        health.database.status === 'ok'
          ? `Kết nối tốt · ${health.database.latencyMs ?? 0} ms`
          : health.database.error || 'Lỗi kết nối DB',
    },
    {
      label: 'Redis Cache',
      icon: HardDrive,
      tone:
        health.redis.status === 'ok'
          ? ('ok' as const)
          : health.redis.status === 'disabled'
            ? ('warn' as const)
            : ('error' as const),
      detail:
        health.redis.status === 'ok'
          ? `Sẵn sàng · ${health.redis.latencyMs ?? 0} ms`
          : health.redis.status === 'disabled'
            ? 'Chưa bật REDIS_URL'
            : health.redis.error || 'Ngừng kết nối',
    },
    {
      label: 'SMTP Email',
      icon: Mail,
      tone: health.mail.configured ? ('ok' as const) : ('warn' as const),
      detail: health.mail.configured
        ? `${health.mail.host}:${health.mail.port}`
        : 'Chưa cấu hình SMTP',
    },
    {
      label: 'Cloudflare R2',
      icon: Cloud,
      tone:
        health.storage.status === 'ok'
          ? ('ok' as const)
          : health.storage.status === 'unconfigured'
            ? ('warn' as const)
            : ('error' as const),
      detail:
        health.storage.status === 'ok'
          ? `${health.storage.bucket || 'R2'} · ${health.storage.latencyMs ?? 0} ms`
          : health.storage.status === 'unconfigured'
            ? 'Chưa cấu hình R2'
            : health.storage.error || 'Lỗi kết nối R2',
    },
    {
      label: 'AI Chấm bài',
      icon: Sparkles,
      tone:
        health.ai.configured && health.ai.runtimeEnabled
          ? ('ok' as const)
          : health.ai.configured
            ? ('warn' as const)
            : ('warn' as const),
      detail: !health.ai.configured
        ? 'Chưa có API key AI'
        : !health.ai.runtimeEnabled
          ? `${health.ai.provider?.toUpperCase()} (đang tắt trong SiteConfig)`
          : `${health.ai.provider?.toUpperCase()} · ${health.ai.autoGradeOnSubmit ? 'Tự động' : 'Thủ công'}`,
    },
  ]

  return (
    <section
      data-testid="card-system-health"
      className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold tracking-wider text-slate-600 uppercase">
          Trạng thái Hạ tầng & Tích hợp
        </h2>
        <span className="text-[11px] text-slate-400">
          Kiểm tra lúc {new Date(health.checkedAt).toLocaleTimeString('vi-VN')}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => {
          const Icon = c.icon
          return (
            <div
              key={c.label}
              className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5"
            >
              <Icon className="mt-0.5 size-4 shrink-0 text-slate-500" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <HealthDot tone={c.tone} />
                  <p className="truncate text-xs font-semibold text-slate-900">{c.label}</p>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-slate-500" title={c.detail}>
                  {c.detail}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function AdminAnalyticsSection({
  days,
  onDaysChange,
  analytics,
  fallbackDailyActivity,
}: {
  days: 7 | 30 | 90
  onDaysChange: (next: 7 | 30 | 90) => void
  analytics?: AdminAnalytics
  fallbackDailyActivity: DailyActivityPoint[]
}): ReactElement {
  const dailyActivity =
    analytics && analytics.dailyActivity.length > 0
      ? analytics.dailyActivity
      : fallbackDailyActivity

  const maxDailyTotal = Math.max(
    1,
    ...dailyActivity.map((d) => Math.max(d.attemptsCount, d.newUsersCount, d.challengesCount)),
  )
  const totalAttempts = dailyActivity.reduce((s, d) => s + d.attemptsCount, 0)
  const totalUsers = dailyActivity.reduce((s, d) => s + d.newUsersCount, 0)
  const totalChallenges = dailyActivity.reduce((s, d) => s + d.challengesCount, 0)

  // Condense dense 30d/90d series into readable bars while keeping 7d exact 7 columns.
  const displayBars =
    dailyActivity.length <= 14
      ? dailyActivity
      : dailyActivity.slice(-30)

  return (
    <div className="mt-5 space-y-5">
      {/* Activity Trend with 7 / 30 / 90 day toggle */}
      {dailyActivity.length > 0 && (
        <section
          data-testid="card-daily-activity"
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Hoạt động {days} ngày gần nhất
              </h2>
              <p className="text-xs text-slate-500">
                Tổng {days} ngày: {totalAttempts} lượt thi · {totalUsers} học viên mới ·{' '}
                {totalChallenges} trận đấu trường
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-xs bg-blue-600" aria-hidden="true" />
                  Lượt thi
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-xs bg-emerald-500" aria-hidden="true" />
                  Tài khoản mới
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-xs bg-purple-600" aria-hidden="true" />
                  Thách đấu
                </span>
              </div>

              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {([7, 30, 90] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onDaysChange(d)}
                    className={cn(
                      'cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                      days === d
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900',
                    )}
                  >
                    {d} ngày
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            className={cn(
              'mt-4 grid gap-1.5 pt-2',
              displayBars.length <= 7
                ? 'grid-cols-7 gap-2'
                : 'grid-cols-10 sm:grid-cols-15',
            )}
          >
            {displayBars.map((day) => {
              const shortDate = day.date.slice(5).split('-').reverse().join('/')
              const pct = (count: number) =>
                count > 0 ? Math.max(8, Math.round((count / maxDailyTotal) * 100)) : 4
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center gap-1.5 rounded-lg bg-slate-50/70 px-1 py-2"
                >
                  <div className="flex h-24 w-full items-end justify-center gap-0.5">
                    <div
                      title={`${day.date}: ${day.attemptsCount} lượt thi`}
                      style={{ height: `${pct(day.attemptsCount)}%` }}
                      className="w-2 rounded-t-xs bg-blue-600 transition-all"
                    />
                    <div
                      title={`${day.date}: ${day.newUsersCount} tài khoản mới`}
                      style={{ height: `${pct(day.newUsersCount)}%` }}
                      className="w-2 rounded-t-xs bg-emerald-500 transition-all"
                    />
                    <div
                      title={`${day.date}: ${day.challengesCount} trận đấu trường`}
                      style={{ height: `${pct(day.challengesCount)}%` }}
                      className="w-2 rounded-t-xs bg-purple-600 transition-all"
                    />
                  </div>
                  <span className="font-mono text-[10px] font-medium text-slate-600">
                    {shortDate}
                  </span>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Deep Analytics Cards when analytics data is available */}
      {analytics && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {/* Level Breakdown */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center gap-2">
              <BarChart3 className="size-4 text-blue-600" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                Điểm trung bình & Lượt thi theo Cấp độ ({days} ngày)
              </h2>
            </div>
            {analytics.levelBreakdown.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                Chưa có lượt làm bài nào trong {days} ngày qua.
              </p>
            ) : (
              <div className="space-y-3">
                {analytics.levelBreakdown.map((item) => (
                  <div key={item.levelSlug}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        {levelLabel(item.levelSlug)}
                      </span>
                      <span className="text-slate-600">
                        <strong className="text-slate-900">{item.avgScorePct}%</strong> TB ·{' '}
                        {item.attemptsCount} lượt · {item.uniqueUsers} học viên
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          item.avgScorePct >= 75
                            ? 'bg-emerald-500'
                            : item.avgScorePct >= 50
                              ? 'bg-blue-500'
                              : 'bg-amber-500',
                        )}
                        style={{ width: `${Math.min(100, Math.max(4, item.avgScorePct))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Teacher Grading Performance & SLA */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center gap-2">
              <Clock className="size-4 text-amber-600" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                Hiệu suất Chấm bài & Thời gian chờ SLA ({days} ngày)
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] font-medium text-slate-500">Writing đã chấm / đang chờ</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {analytics.gradingPerformance.writingGradedInRange}{' '}
                  <span className="text-xs font-medium text-amber-700">
                    / {analytics.gradingPerformance.writingPending} chờ
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  SLA chờ TB:{' '}
                  {analytics.gradingPerformance.avgWritingWaitHours !== null
                    ? `${analytics.gradingPerformance.avgWritingWaitHours} giờ`
                    : '—'}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] font-medium text-slate-500">
                  Speaking đã chấm / đang chờ
                </p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {analytics.gradingPerformance.speakingGradedInRange}{' '}
                  <span className="text-xs font-medium text-amber-700">
                    / {analytics.gradingPerformance.speakingPending} chờ
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  SLA chờ TB:{' '}
                  {analytics.gradingPerformance.avgSpeakingWaitHours !== null
                    ? `${analytics.gradingPerformance.avgSpeakingWaitHours} giờ`
                    : '—'}
                </p>
              </div>
            </div>

            {analytics.gradingPerformance.topGraders.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold text-slate-600">
                  Giáo viên / Admin chấm bài tích cực nhất
                </p>
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {analytics.gradingPerformance.topGraders.slice(0, 5).map((g) => (
                    <div
                      key={g.graderId}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-slate-800">
                        {g.fullName || g.username}{' '}
                        <span className="text-slate-400">@{g.username}</span>
                      </span>
                      <span className="text-slate-600">
                        <strong className="text-emerald-700">{g.total} bài</strong> (W:{' '}
                        {g.writingCount} · S: {g.speakingCount})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Top Exams & Top Schools */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2">
              <Award className="size-4 text-indigo-600" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                Top Đề thi phổ biến ({days} ngày)
              </h2>
            </div>
            {analytics.topExams.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">Chưa có dữ liệu đề thi.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {analytics.topExams.map((ex, idx) => (
                  <div
                    key={`${ex.examId}-${idx}`}
                    className="flex items-center justify-between gap-2 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800">{ex.examTitle}</p>
                      <p className="text-[11px] text-slate-500">{levelLabel(ex.levelSlug)}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-semibold text-slate-900">{ex.attemptsCount} lượt</p>
                      <p className="text-[11px] text-emerald-700">TB {ex.avgScorePct}%</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="mb-3 flex items-center gap-2">
                <Building2 className="size-4 text-emerald-600" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Top Trường học năng động ({days} ngày)
                </h3>
              </div>
              {analytics.topSchools.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">Chưa có dữ liệu trường.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {analytics.topSchools.slice(0, 5).map((s) => (
                    <div
                      key={s.schoolId}
                      className="flex items-center justify-between gap-2 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">{s.schoolName}</p>
                        <p className="text-[11px] text-slate-500">
                          {s.studentsCount} học viên{s.city ? ` · ${s.city}` : ''}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-semibold text-slate-900">{s.attemptsCount} lượt thi</p>
                        <p className="text-[11px] text-indigo-700">
                          +{s.totalPoints.toLocaleString('vi-VN')} điểm
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Hardest Objective Questions */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2">
              <FileWarning className="size-4 text-rose-600" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                Top câu hỏi hay làm sai nhất (Rà soát đáp án / độ khó)
              </h2>
            </div>
            {analytics.hardestQuestions.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-1.5 py-10 text-center text-xs text-slate-500">
                <CheckCircle2 className="size-5 text-emerald-500" aria-hidden="true" />
                <span>Chưa đủ dữ liệu lặp lại (cần tối thiểu 2 lượt làm bài khách quan).</span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {analytics.hardestQuestions.map((q) => (
                  <div
                    key={`${q.examId}-${q.partName}-${q.questionKey}`}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">{q.examTitle}</p>
                        <p className="truncate text-[11px] text-slate-500">
                          Phần: {q.partName} · Mã câu:{' '}
                          <span className="font-mono text-slate-700">{q.questionKey}</span>
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                        <AlertCircle className="size-3" aria-hidden="true" />
                        Sai {q.wrongRatePct}% ({q.wrongCount}/{q.totalCount})
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-rose-500"
                        style={{ width: `${Math.min(100, q.wrongRatePct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
