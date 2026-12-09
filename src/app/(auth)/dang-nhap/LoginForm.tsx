"use client";

import Link from "next/link";
import { useActionState, type CSSProperties, type ReactNode } from "react";
import { display } from "@/app/landing-fonts";
import { login } from "@/app/actions/auth";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { useNextParam } from "@/components/useNextParam";
import { useOAuthError } from "@/components/useOAuthError";

/** social: nút Google/Facebook (server component trong Suspense, xem SocialLogin) */
export function LoginForm({ social }: { social?: ReactNode }) {
  const [state, action] = useActionState(login, {});
  const next = useNextParam();
  const oauthError = useOAuthError();
  // Giữ ?next= khi chuyển qua lại giữa đăng nhập và đăng ký
  const other = next ? `/dang-ky?next=${encodeURIComponent(next)}` : "/dang-ky";
  return (
    <form action={action} className="ui-stagger space-y-4" style={{ "--d0": "0.25s" } as CSSProperties}>
      <div>
        <h1 className={`${display.className} text-3xl font-semibold text-[#3f1a2a]`}>Chào mừng trở lại</h1>
        <p className="mt-1 text-sm text-stone-500">Đăng nhập để tiếp tục chăm chút tấm thiệp của hai bạn.</p>
      </div>
      <input type="hidden" name="next" value={next} />
      <FormMessage message={state.message ?? oauthError} />
      {social}
      <Field label="Email" name="email" type="email" defaultValue={state.values?.email} autoComplete="email" required errors={state.errors?.email} />
      <Field
        label="Mật khẩu"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        errors={state.errors?.password}
      />
      <SubmitButton className="w-full">Đăng nhập</SubmitButton>
      <p className="text-center text-sm text-stone-600">
        Chưa có tài khoản?{" "}
        <Link href={other} className="font-semibold text-brand">
          Đăng ký miễn phí
        </Link>
      </p>
      <p className="text-center text-xs text-stone-400">
        Khi tiếp tục, bạn đồng ý với{" "}
        <Link href="/chinh-sach-quyen-rieng-tu" className="underline underline-offset-2 hover:text-stone-600">
          Chính sách quyền riêng tư
        </Link>
      </p>
    </form>
  );
}
