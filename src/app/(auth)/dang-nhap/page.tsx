import type { Metadata } from "next";
import { Suspense } from "react";
import { RedirectIfSignedIn } from "@/components/RedirectIfSignedIn";
import { SocialLogin } from "@/components/SocialLogin";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function Page() {
  return (
    <>
      {/* Đã đăng nhập thì chuyển thẳng về trang quản lý; form vẫn được prerender tĩnh */}
      <Suspense>
        <RedirectIfSignedIn area="user" />
      </Suspense>
      <LoginForm
        social={
          <Suspense fallback={null}>
            <SocialLogin mode="login" />
          </Suspense>
        }
      />
    </>
  );
}
