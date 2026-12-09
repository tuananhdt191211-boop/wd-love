import type { Metadata } from "next";
import { Suspense } from "react";
import { RedirectIfSignedIn } from "@/components/RedirectIfSignedIn";
import { SocialLogin } from "@/components/SocialLogin";
import { SignupForm } from "./SignupForm";

export const metadata: Metadata = { title: "Đăng ký" };

export default function Page() {
  return (
    <>
      {/* Đã đăng nhập thì chuyển thẳng về trang quản lý; form vẫn được prerender tĩnh */}
      <Suspense>
        <RedirectIfSignedIn area="user" />
      </Suspense>
      <SignupForm
        social={
          <Suspense fallback={null}>
            <SocialLogin mode="signup" />
          </Suspense>
        }
      />
    </>
  );
}
