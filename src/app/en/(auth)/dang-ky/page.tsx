import type { Metadata } from "next";
import { Suspense } from "react";
import { RedirectIfSignedIn } from "@/components/RedirectIfSignedIn";
import { SocialLogin } from "@/components/SocialLogin";
import { langAlternates } from "@/lib/site-lang";
import { SignupForm } from "../../../(auth)/dang-ky/SignupForm";

export const metadata: Metadata = { title: "Sign up", alternates: langAlternates("/dang-ky", "en") };

export default function Page({ searchParams }: PageProps<"/en/dang-ky">) {
  return (
    <>
      <Suspense>
        <RedirectIfSignedIn area="user" searchParams={searchParams} />
      </Suspense>
      <SignupForm
        lang="en"
        social={
          <Suspense fallback={null}>
            <SocialLogin mode="signup" lang="en" />
          </Suspense>
        }
      />
    </>
  );
}
