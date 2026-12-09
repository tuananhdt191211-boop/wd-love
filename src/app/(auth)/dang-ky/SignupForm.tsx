"use client";

import Link from "next/link";
import { useActionState, type CSSProperties, type ReactNode } from "react";
import { display } from "@/app/landing-fonts";
import { signup } from "@/app/actions/auth";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import { useNextParam } from "@/components/useNextParam";

/** social: nút Google/Facebook (server component trong Suspense, xem SocialLogin) */
export function SignupForm({ social }: { social?: ReactNode }) {
  const [state, action] = useActionState(signup, {});
  const next = useNextParam();
  // Giữ ?next= khi chuyển qua lại giữa đăng nhập và đăng ký
  const other = next ? `/dang-nhap?next=${encodeURIComponent(next)}` : "/dang-nhap";
  return (
    <form action={action} className="ui-stagger space-y-4" style={{ "--d0": "0.25s" } as CSSProperties}>
      <div>
        <h1 className={`${display.className} text-3xl font-semibold text-stone-900`}>Tạo tài khoản</h1>
        <p className="mt-1 text-sm text-stone-500">Miễn phí, không cần thẻ. Gửi thiệp đầu tiên chỉ sau vài phút.</p>
      </div>
      <input type="hidden" name="next" value={next} />
      <FormMessage message={state.message} />
      {social}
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
      <p className="text-center text-xs text-stone-400">
        Khi tiếp tục, bạn đồng ý với{" "}
        <Link href="/chinh-sach-quyen-rieng-tu" className="underline underline-offset-2 hover:text-stone-600">
          Chính sách quyền riêng tư
        </Link>
      </p>
    </form>
  );
}
