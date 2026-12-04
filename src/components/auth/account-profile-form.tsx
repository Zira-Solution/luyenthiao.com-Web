'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Building2, Camera, CheckCircle2, KeyRound, Mail, ShieldCheck, Trash2, User } from 'lucide-react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useMemo, useState, type ChangeEvent } from 'react'
import { useForm, useWatch } from 'react-hook-form'

import { GameButton } from '@/components/ui/game-button'
import { GameInput } from '@/components/ui/game-input'
import { ROUTES } from '@/constants'
import {
  useMyProfile,
  useRequestEmailVerification,
  useUpdateProfile,
  useUploadAvatar,
  useVerifyEmail,
} from '@/hooks'
import { ApiError } from '@/lib/api-client'
import { safeExternalUrl } from '@/lib/site-config'
import { z } from '@/lib/zod'
import { PRESET_AVATARS } from '@/schemas/account'
import type { PublicSchool } from '@/schemas/ranking'

const ALLOWED_AVATAR_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp'])
const MAX_AVATAR_BYTES = 2 * 1024 * 1024

export interface AccountProfileFormProps {
  schools?: PublicSchool[]
}

export function AccountProfileForm({ schools = [] }: AccountProfileFormProps): React.ReactElement {
  const t = useTranslations('Account')
  const profileFormSchema = useMemo(
    () =>
      z.object({
        fullName: z.string().trim().min(1, t('fullNameRequired')).max(150, t('fullNameMax')),
        schoolId: z.string(),
        avatar: z.string().max(500, t('avatarMax')),
      }),
    [t],
  )
  type ProfileFormValues = z.infer<typeof profileFormSchema>

  const profileQuery = useMyProfile()
  const updateProfile = useUpdateProfile()
  const uploadAvatar = useUploadAvatar()
  const requestEmailVerification = useRequestEmailVerification()
  const verifyEmail = useVerifyEmail()
  const profile = profileQuery.data
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const [emailPanelOpen, setEmailPanelOpen] = useState(false)
  const [emailDraft, setEmailDraft] = useState('')
  const [emailPassword, setEmailPassword] = useState('')
  const [verifyToken, setVerifyToken] = useState('')
  const [emailSentTo, setEmailSentTo] = useState<string | null>(null)
  const [emailNotice, setEmailNotice] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    resetOptions: { keepDirtyValues: true },
    values: profile
      ? {
          fullName: profile.fullName,
          schoolId: profile.schoolId ? String(profile.schoolId) : '',
          avatar: profile.avatar ?? '',
        }
      : { fullName: '', schoolId: '', avatar: '' },
  })

  const avatarValue = useWatch({ control, name: 'avatar' }) ?? ''
  const previewSrc = safeExternalUrl(avatarValue)

  const handleAvatarFileChange = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setAvatarError(null)
    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setAvatarError(t('invalidFileType'))
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError(t('fileTooLarge'))
      return
    }
    try {
      const { url } = await uploadAvatar.mutateAsync(file)
      setValue('avatar', url, { shouldDirty: true })
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : t('uploadFailed'))
    }
  }

  const onSubmit = (values: ProfileFormValues): void => {
    const parsedSchoolId = values.schoolId ? Number.parseInt(values.schoolId, 10) : null
    updateProfile.mutate({
      fullName: values.fullName.trim(),
      schoolId: parsedSchoolId !== null && Number.isFinite(parsedSchoolId) ? parsedSchoolId : null,
      avatar: values.avatar.trim(),
    })
  }

  const currentEmailNormalized = (profile?.email ?? '').trim().toLowerCase()
  const draftEmailNormalized = emailDraft.trim().toLowerCase()
  const isChangingEmail = Boolean(
    draftEmailNormalized && draftEmailNormalized !== currentEmailNormalized,
  )

  const handleToggleEmailPanel = (): void => {
    setEmailError(null)
    setEmailNotice(null)
    setEmailSentTo(null)
    setVerifyToken('')
    setEmailPassword('')
    setEmailDraft(profile?.email ?? '')
    setEmailPanelOpen((prev) => !prev)
  }

  const handleSendVerification = async (): Promise<void> => {
    setEmailError(null)
    setEmailNotice(null)
    try {
      const trimmedEmail = emailDraft.trim()
      const res = await requestEmailVerification.mutateAsync({
        ...(trimmedEmail ? { email: trimmedEmail } : {}),
        ...(isChangingEmail && profile?.hasPassword ? { currentPassword: emailPassword } : {}),
      })
      setEmailSentTo(res.sentTo)
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : t('genericError'))
    }
  }

  const handleConfirmEmailToken = async (): Promise<void> => {
    const trimmed = verifyToken.trim()
    if (!trimmed) {
      setEmailError(t('emailCodeRequired'))
      return
    }
    setEmailError(null)
    try {
      await verifyEmail.mutateAsync(trimmed)
      setEmailNotice(t('emailVerifiedSuccess'))
      setVerifyToken('')
      setEmailSentTo(null)
      setEmailPanelOpen(false)
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : t('genericError'))
    }
  }

  const errorMessage =
    updateProfile.error instanceof ApiError
      ? updateProfile.error.message
      : updateProfile.error
        ? t('genericError')
        : profileQuery.error instanceof ApiError
          ? profileQuery.error.message
          : null

  return (
    <div className="flex w-full max-w-[540px] flex-col items-center">
      <div className="bg-ranking-table-bg border-ranking-table-border w-full rounded-[2rem] border-3 p-8 shadow-[0_15px_30px_rgba(0,0,0,0.5)] backdrop-blur-md md:p-10">
        <h1 className="font-heading mb-6 text-center text-3xl font-black tracking-wider text-white uppercase md:text-4xl">
          {t('title')}
        </h1>

        {profile && (
          <div className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-white/85 sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 shrink-0 text-amber-300" />
              <span className="truncate font-bold">@{profile.username}</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span className="font-bold">
                {profile.role === 'ADMIN' ? t('roleAdmin') : t('roleStudent')}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
              <Mail className="h-4 w-4 shrink-0 text-sky-300" />
              <span className="truncate">{profile.email || t('emailMissing')}</span>
              {profile.email &&
                (profile.emailVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                    <CheckCircle2 className="h-3 w-3" aria-hidden />
                    {t('emailVerifiedBadge')}
                  </span>
                ) : (
                  <span className="rounded-full border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                    {t('emailUnverifiedBadge')}
                  </span>
                ))}
              {profile.googleLinked && (
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                  {t('googleLinked')}
                </span>
              )}
              <button
                type="button"
                onClick={handleToggleEmailPanel}
                className="ml-auto cursor-pointer text-[11px] font-bold text-amber-300 underline underline-offset-2 transition hover:text-amber-200"
              >
                {t('manageEmail')}
              </button>
            </div>
          </div>
        )}

        {emailNotice && (
          <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-center text-xs font-bold text-emerald-300">
            {emailNotice}
          </div>
        )}

        {emailPanelOpen && profile && (
          <div className="mb-6 space-y-3 rounded-2xl border border-sky-400/30 bg-slate-900/60 p-4 text-xs text-white">
            <p className="font-bold tracking-wide text-sky-200 uppercase">
              {t('emailPanelTitle')}
            </p>
            {emailError && (
              <p role="alert" className="rounded-lg bg-red-500/15 px-3 py-2 font-bold text-red-300">
                {emailError}
              </p>
            )}
            {emailSentTo && (
              <p className="rounded-lg bg-emerald-500/15 px-3 py-2 font-semibold text-emerald-200">
                {t('emailCodeSent', { email: emailSentTo })}
              </p>
            )}
            <div className="space-y-2">
              <label htmlFor="account-email-draft" className="block font-semibold text-white/80">
                {t('newEmailLabel')}
              </label>
              <input
                id="account-email-draft"
                type="email"
                value={emailDraft}
                onChange={(e) => setEmailDraft(e.target.value)}
                placeholder="email@example.com"
                className="w-full rounded-xl border border-white/20 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
              />
            </div>
            {isChangingEmail && profile.hasPassword && (
              <div className="space-y-2">
                <label
                  htmlFor="account-email-password"
                  className="block font-semibold text-white/80"
                >
                  {t('currentPasswordForEmail')}
                </label>
                <input
                  id="account-email-password"
                  type="password"
                  value={emailPassword}
                  onChange={(e) => setEmailPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/20 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={requestEmailVerification.isPending}
                onClick={() => void handleSendVerification()}
                className="cursor-pointer rounded-xl bg-sky-500 px-3.5 py-2 font-bold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
              >
                {requestEmailVerification.isPending
                  ? t('sendingEmailCode')
                  : t('sendEmailCode')}
              </button>
            </div>
            <div className="flex flex-col gap-2 border-t border-white/10 pt-3 sm:flex-row sm:items-center">
              <input
                type="text"
                aria-label={t('emailCodeLabel')}
                placeholder={t('emailCodePlaceholder')}
                value={verifyToken}
                onChange={(e) => setVerifyToken(e.target.value)}
                className="flex-1 rounded-xl border border-white/20 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
              />
              <button
                type="button"
                disabled={verifyEmail.isPending}
                onClick={() => void handleConfirmEmailToken()}
                className="cursor-pointer rounded-xl bg-emerald-500 px-4 py-2 font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
              >
                {verifyEmail.isPending ? t('verifyingEmail') : t('confirmEmailCode')}
              </button>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-center text-xs font-bold text-red-400">
            {errorMessage}
          </div>
        )}

        {updateProfile.isSuccess && (
          <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-center text-xs font-bold text-emerald-400">
            {t('saveSuccess')}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-col gap-5">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="mb-3 text-xs font-bold tracking-wide text-white/80 uppercase md:text-sm">
              {t('avatarLabel')}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-amber-300/70 bg-slate-900/80">
                {previewSrc ? (
                  <img
                    src={previewSrc}
                    alt={profile?.fullName || profile?.username || 'Avatar'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-7 w-7 text-white/60" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20">
                  <Camera className="h-3.5 w-3.5 text-amber-300" />
                  <span>{uploadAvatar.isPending ? t('uploading') : t('uploadFromDevice')}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    aria-label={t('uploadAvatarAria')}
                    disabled={profileQuery.isLoading || uploadAvatar.isPending}
                    onChange={(e) => void handleAvatarFileChange(e)}
                    className="sr-only"
                  />
                </label>
                {previewSrc && (
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarError(null)
                      setValue('avatar', '', { shouldDirty: true })
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/25"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t('removeAvatar')}</span>
                  </button>
                )}
              </div>
            </div>

            {avatarError && (
              <p role="alert" className="mt-2.5 text-xs font-bold text-rose-300">
                {avatarError}
              </p>
            )}

            <div className="mt-3">
              <p className="mb-2 text-[11px] font-semibold text-white/65">{t('avatarHint')}</p>
              <div className="flex flex-wrap gap-2">
                {PRESET_AVATARS.map((preset) => {
                  const selected = avatarValue === preset.src
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-label={t('selectPresetAria', { label: preset.label })}
                      aria-pressed={selected}
                      onClick={() => {
                        setAvatarError(null)
                        setValue('avatar', preset.src, { shouldDirty: true })
                      }}
                      className={`flex h-10 w-10 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 bg-slate-900/70 transition ${
                        selected
                          ? 'scale-105 border-amber-400 ring-2 ring-amber-300/60'
                          : 'border-white/15 hover:border-white/45'
                      }`}
                    >
                      <img src={preset.src} alt={preset.label} className="h-full w-full object-cover" />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="w-full">
            <label
              htmlFor="account-fullName"
              className="mb-2 ml-1 block text-xs font-bold tracking-wide text-white/80 uppercase md:text-sm"
            >
              {t('fullNameLabel')}
            </label>
            <GameInput
              id="account-fullName"
              type="text"
              placeholder={t('fullNamePlaceholder')}
              disabled={profileQuery.isLoading}
              {...register('fullName')}
            />
            {errors.fullName && (
              <p className="mt-1.5 ml-1 text-xs font-bold text-red-400">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div className="w-full">
            <label
              htmlFor="account-schoolId"
              className="mb-2 ml-1 flex items-center gap-1.5 text-xs font-bold tracking-wide text-white/80 uppercase md:text-sm"
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>{t('schoolLabel')}</span>
            </label>
            <select
              id="account-schoolId"
              disabled={profileQuery.isLoading}
              {...register('schoolId')}
              className="w-full rounded-2xl border-2 border-white/15 bg-slate-900/75 px-4 py-3 text-sm font-bold text-white transition outline-none focus:border-amber-400 disabled:opacity-60"
            >
              <option value="">{t('noSchool')}</option>
              {schools.map((school) => (
                <option key={school.id} value={String(school.id)}>
                  {school.name}
                  {school.city ? ` (${school.city})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-2">
            <GameButton
              type="submit"
              disabled={profileQuery.isLoading || updateProfile.isPending}
              className="w-full text-base md:text-lg"
            >
              {updateProfile.isPending ? t('saving') : t('saveChanges')}
            </GameButton>
          </div>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs font-bold">
          <Link
            href={
              profile?.hasPassword === false
                ? `${ROUTES.ACCOUNT_CHANGE_PASSWORD}?mode=set`
                : ROUTES.ACCOUNT_CHANGE_PASSWORD
            }
            className="inline-flex items-center gap-1.5 text-amber-300 transition hover:text-amber-200"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>
              {profile?.hasPassword === false ? t('setPassword') : t('changePassword')}
            </span>
          </Link>
          <Link href={ROUTES.HOME} className="text-white/70 transition hover:text-white">
            {t('backHome')}
          </Link>
        </div>
      </div>
    </div>
  )
}
