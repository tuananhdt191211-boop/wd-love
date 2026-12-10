import type { Metadata } from "next";
import { Suspense } from "react";
import { RedirectIfSignedIn } from "@/components/RedirectIfSignedIn";
import { SocialLogin } from "@/components/SocialLogin";
import { langAlternates } from "@/lib/site-lang";
import { LoginForm } from "../../../(auth)/dang-nhap/LoginForm";

export const metadata: Metadata = { title: "Log in", alternates: langAlternates("/dang-nhap", "en") };

export default function Page({ searchParams }: PageProps<"/en/dang-nhap">) {
  return (
    <>
      <Suspense>
        <RedirectIfSignedIn area="user" searchParams={searchParams} />
      </Suspense>
      <LoginForm
        lang="en"
        social={
          <Suspense fallback={null}>
            <SocialLogin mode="login" lang="en" />
          </Suspense>
        }
      />
    </>
  );
}
