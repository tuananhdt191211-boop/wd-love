"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import { Field, FormMessage, SubmitButton } from "@/components/ui";

export default function LoginPage() {
  const [state, action] = useActionState(login, {});
  return (
    <form action={action} className="space-y-4">
      <h1 className="text-xl font-bold">Đăng nhập</h1>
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
        <Link href="/dang-ky" className="font-semibold text-brand">
          Đăng ký miễn phí
        </Link>
      </p>
    </form>
  );
}
