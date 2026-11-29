import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthPageShell } from "@/components/auth/auth-page-shell";
import { SignupForm } from "@/components/auth/signup-form";
import { APP_NAME, ROUTES } from "@/constants";
import { getPublicSchools } from "@/lib/api/public";

const DESCRIPTION = `Tạo tài khoản ${APP_NAME} miễn phí để luyện thi tiếng Anh và lưu lại kết quả bài làm.`;

export const metadata: Metadata = {
  title: "Đăng ký",
  description: DESCRIPTION,
  keywords: ["đăng ký", "tạo tài khoản", "sign up", APP_NAME],
  alternates: { canonical: ROUTES.SIGNUP },
  openGraph: {
    title: "Đăng ký",
    description: DESCRIPTION,
  },
};

export default async function SignupPage(): Promise<React.ReactElement> {
  const schoolsRes = await getPublicSchools();
  const schools = schoolsRes.ok ? schoolsRes.data : [];

  return (
    <AuthPageShell>
      <Suspense fallback={null}>
        <SignupForm schools={schools} />
      </Suspense>
    </AuthPageShell>
  );
}
