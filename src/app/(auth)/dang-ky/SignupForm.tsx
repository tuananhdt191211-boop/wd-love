"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signup } from "@/app/actions/auth";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { useNextParam } from "@/components/useNextParam";

export function SignupForm() {
  const [state, action] = useActionState(signup, {});
  const next = useNextParam();
  // Giữ ?next= khi chuyển qua lại giữa đăng nhập và đăng ký
  const other = next ? `/dang-nhap?next=${encodeURIComponent(next)}` : "/dang-nhap";
  return (
    <form action={action} className="space-y-4">
      <h1 className="text-xl font-bold">Tạo tài khoản</h1>
      <input type="hidden" name="next" value={next} />
      <FormMessage message={state.message} />
      <Field label="Họ tên" name="name" defaultValue={state.values?.name} autoComplete="name" required errors={state.errors?.name} />
      <Field label="Email" name="email" type="email" defaultValue={state.values?.email} autoComplete="email" required errors={state.errors?.email} />
      <Field
        label="Mật khẩu"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        errors={state.errors?.password}
      />
      <SubmitButton className="w-full">Đăng ký</SubmitButton>
      <p className="text-center text-sm text-stone-600">
        Đã có tài khoản?{" "}
        <Link href={other} className="font-semibold text-brand">
          Đăng nhập
        </Link>
      </p>
    </form>
  );
}
