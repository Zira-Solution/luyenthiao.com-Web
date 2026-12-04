"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";

import { GameButton } from "@/components/ui/game-button";
import { GameInput } from "@/components/ui/game-input";
import { ROUTES } from "@/constants";
import { useChangePassword } from "@/hooks";
import { ApiError } from "@/lib/api-client";
import { z } from "@/lib/zod";

const subscribeNoop = () => () => {};
const getSetPasswordSnapshot = (): boolean =>
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).get("mode") === "set";
const getSetPasswordServerSnapshot = (): boolean => false;

export function ChangePasswordForm(): React.ReactElement {
  const t = useTranslations("Auth.ChangePassword");
  const isSettingPassword = useSyncExternalStore(
    subscribeNoop,
    getSetPasswordSnapshot,
    getSetPasswordServerSnapshot,
  );

  const changePasswordSchema = useMemo(
    () =>
      z
        .object({
          currentPassword: isSettingPassword
            ? z.string().optional()
            : z.string().min(1, t("currentRequired")),
          newPassword: z.string().min(8, t("passwordMin")).max(72, t("passwordMax")),
          confirmNewPassword: z.string(),
        })
        .refine((data) => data.newPassword === data.confirmNewPassword, {
          message: t("passwordMismatch"),
          path: ["confirmNewPassword"],
        }),
    [t, isSettingPassword],
  );
  type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

  const changePassword = useChangePassword();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({ resolver: zodResolver(changePasswordSchema) });

  const onSubmit = (values: ChangePasswordFormValues): void => {
    changePassword.mutate(
      {
        ...(isSettingPassword ? {} : { currentPassword: values.currentPassword ?? "" }),
        newPassword: values.newPassword,
      },
      { onSuccess: () => reset() },
    );
  };

  const errorMessage =
    changePassword.error instanceof ApiError
      ? changePassword.error.message
      : changePassword.error
        ? t("genericError")
        : null;

  return (
    <div className="w-full max-w-[500px] flex flex-col items-center">
      <div className="w-full bg-ranking-table-bg backdrop-blur-md border-3 border-ranking-table-border rounded-[2rem] p-8 md:p-10 shadow-[0_15px_30px_rgba(0,0,0,0.5)]">
        <h1 className="text-3xl md:text-4xl font-black uppercase text-center text-white tracking-wider mb-8 font-heading">
          {isSettingPassword ? t("setHeading") : t("heading")}
        </h1>

        {errorMessage && (
          <div className="mb-6 p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-bold text-center">
            {errorMessage}
          </div>
        )}

        {changePassword.isSuccess && (
          <div className="mb-6 p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-bold text-center">
            {t("success")}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="w-full flex flex-col gap-5">
          {!isSettingPassword && (
            <div className="w-full">
              <label
                htmlFor="cp-current-password"
                className="block text-white/80 font-bold text-xs md:text-sm mb-2 ml-1 tracking-wide uppercase"
              >
                {t("currentLabel")}
              </label>
              <GameInput
                id="cp-current-password"
                type="password"
                autoComplete="current-password"
                placeholder={t("currentPlaceholder")}
                {...register("currentPassword")}
              />
              {errors.currentPassword && (
                <p className="mt-1.5 ml-1 text-red-400 text-xs font-bold">
                  {errors.currentPassword.message}
                </p>
              )}
            </div>
          )}

          <div className="w-full">
            <label
              htmlFor="cp-new-password"
              className="block text-white/80 font-bold text-xs md:text-sm mb-2 ml-1 tracking-wide uppercase"
            >
              {t("newPasswordLabel")}
            </label>
            <GameInput
              id="cp-new-password"
              type="password"
              autoComplete="new-password"
              placeholder={t("newPasswordPlaceholder")}
              {...register("newPassword")}
            />
            {errors.newPassword && (
              <p className="mt-1.5 ml-1 text-red-400 text-xs font-bold">{errors.newPassword.message}</p>
            )}
          </div>

          <div className="w-full">
            <label
              htmlFor="cp-confirm-password"
              className="block text-white/80 font-bold text-xs md:text-sm mb-2 ml-1 tracking-wide uppercase"
            >
              {t("confirmLabel")}
            </label>
            <GameInput
              id="cp-confirm-password"
              type="password"
              autoComplete="new-password"
              placeholder={t("confirmPlaceholder")}
              {...register("confirmNewPassword")}
            />
            {errors.confirmNewPassword && (
              <p className="mt-1.5 ml-1 text-red-400 text-xs font-bold">
                {errors.confirmNewPassword.message}
              </p>
            )}
          </div>

          <div className="mt-4 flex justify-center">
            <GameButton
              className="w-full max-w-[260px]"
              type="submit"
              variant="primary"
              disabled={changePassword.isPending}
            >
              {changePassword.isPending
                ? t("processing")
                : isSettingPassword
                  ? t("setSubmit")
                  : t("submit")}
            </GameButton>
          </div>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs font-bold">
          <Link href={ROUTES.ACCOUNT} className="text-amber-300 transition hover:text-amber-200">
            {t("backToProfile")}
          </Link>
          <Link href={ROUTES.HOME} className="text-white/70 transition hover:text-white">
            {t("backHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}
