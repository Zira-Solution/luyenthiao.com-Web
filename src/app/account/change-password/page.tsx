import type { Metadata } from "next";

import { ChangePasswordForm } from "@/components/auth";
import { fetchPageSiteMetadata } from "@/lib/site-metadata";

export function generateMetadata(): Promise<Metadata> {
  return fetchPageSiteMetadata({
    title: "Đổi mật khẩu",
    description: "Đổi mật khẩu tài khoản {siteName} của bạn.",
    keywords: ["đổi mật khẩu", "tài khoản"],
    canonical: "/account/change-password",
    robots: { index: false, follow: false },
  });
}

export default function ChangePasswordPage(): React.ReactElement {
  return (
    <main className="min-h-screen flex items-center justify-center bg-page-bg px-4 py-12">
      <ChangePasswordForm />
    </main>
  );
}
