"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { useNextParam } from "@/components/useNextParam";

export function LoginForm() {
  const [state, action] = useActionState(login, {});
  const next = useNextParam();
  // Giữ ?next= khi chuyển qua lại giữa đăng nhập và đăng ký
  const other = next ? `/dang-ky?next=${encodeURIComponent(next)}` : "/dang-ky";
  return (
    <form action={action} className="space-y-4">
      <h1 className="text-xl font-bold">Đăng nhập</h1>
      <input type="hidden" name="next" value={next} />
      <FormMessage message={state.message} />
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
    </form>
  );
}
