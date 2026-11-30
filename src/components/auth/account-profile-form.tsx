'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Building2, KeyRound, Mail, ShieldCheck, User } from 'lucide-react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'

import { GameButton } from '@/components/ui/game-button'
import { GameInput } from '@/components/ui/game-input'
import { ROUTES } from '@/constants'
import { useMyProfile, useUpdateProfile } from '@/hooks'
import { ApiError } from '@/lib/api-client'
import { z } from '@/lib/zod'
import type { PublicSchool } from '@/schemas/ranking'

const profileFormSchema = z.object({
  fullName: z.string().trim().min(1, 'Vui lòng nhập họ tên').max(150, 'Họ tên tối đa 150 ký tự'),
  schoolId: z.string(),
})

type ProfileFormValues = z.infer<typeof profileFormSchema>

export interface AccountProfileFormProps {
  schools?: PublicSchool[]
}

export function AccountProfileForm({ schools = [] }: AccountProfileFormProps): React.ReactElement {
  const profileQuery = useMyProfile()
  const updateProfile = useUpdateProfile()
  const profile = profileQuery.data

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    values: profile
      ? {
          fullName: profile.fullName,
          schoolId: profile.schoolId ? String(profile.schoolId) : '',
        }
      : { fullName: '', schoolId: '' },
  })

  const onSubmit = (values: ProfileFormValues): void => {
    const parsedSchoolId = values.schoolId ? Number.parseInt(values.schoolId, 10) : null
    updateProfile.mutate({
      fullName: values.fullName.trim(),
      schoolId: parsedSchoolId !== null && Number.isFinite(parsedSchoolId) ? parsedSchoolId : null,
    })
  }

  const errorMessage =
    updateProfile.error instanceof ApiError
      ? updateProfile.error.message
      : updateProfile.error
        ? 'Đã có lỗi xảy ra, vui lòng thử lại.'
        : profileQuery.error instanceof ApiError
          ? profileQuery.error.message
          : null

  return (
    <div className="flex w-full max-w-[540px] flex-col items-center">
      <div className="bg-ranking-table-bg border-ranking-table-border w-full rounded-[2rem] border-3 p-8 shadow-[0_15px_30px_rgba(0,0,0,0.5)] backdrop-blur-md md:p-10">
        <h1 className="font-heading mb-6 text-center text-3xl font-black tracking-wider text-white uppercase md:text-4xl">
          HỒ SƠ TÀI KHOẢN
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
                {profile.role === 'ADMIN' ? 'Quản trị viên' : 'Học viên'}
              </span>
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Mail className="h-4 w-4 shrink-0 text-sky-300" />
              <span className="truncate">{profile.email || 'Chưa cập nhật email'}</span>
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
            Đã cập nhật thông tin tài khoản.
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-col gap-5">
          <div className="w-full">
            <label
              htmlFor="account-fullName"
              className="mb-2 ml-1 block text-xs font-bold tracking-wide text-white/80 uppercase md:text-sm"
            >
              Họ và tên
            </label>
            <GameInput
              id="account-fullName"
              type="text"
              placeholder="Họ và tên"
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
              <span>Trường học</span>
            </label>
            <select
              id="account-schoolId"
              disabled={profileQuery.isLoading}
              {...register('schoolId')}
              className="w-full rounded-2xl border-2 border-white/15 bg-slate-900/75 px-4 py-3 text-sm font-bold text-white transition outline-none focus:border-amber-400 disabled:opacity-60"
            >
              <option value="">-- Chưa chọn trường --</option>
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
              className="w-full py-3.5 text-base md:text-lg"
            >
              {updateProfile.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
            </GameButton>
          </div>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs font-bold">
          <Link
            href={ROUTES.ACCOUNT_CHANGE_PASSWORD}
            className="inline-flex items-center gap-1.5 text-amber-300 transition hover:text-amber-200"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Đổi mật khẩu</span>
          </Link>
          <Link href={ROUTES.HOME} className="text-white/70 transition hover:text-white">
            Về trang chủ
          </Link>
        </div>
      </div>
    </div>
  )
}
