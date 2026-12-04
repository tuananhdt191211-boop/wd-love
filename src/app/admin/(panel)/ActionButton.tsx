"use client";

import { useTransition, type ReactNode } from "react";

/** Nút gọi một server action của admin, có hỏi xác nhận (tùy chọn) và trạng thái đang xử lý. */
export function ActionButton({
  action,
  confirm: confirmText,
  children,
  tone = "default",
}: {
  action: () => Promise<unknown>;
  confirm?: string;
  children: ReactNode;
  tone?: "default" | "danger" | "primary";
}) {
  const [pending, start] = useTransition();
  const cls = {
    default: "border-stone-300 text-stone-700 hover:border-stone-500",
    danger: "border-rose-300 text-rose-700 hover:bg-rose-50",
    primary: "border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-700",
  }[tone];
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirmText && !window.confirm(confirmText)) return;
        start(async () => {
          await action();
        });
      }}
      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${cls}`}
    >
      {pending ? "…" : children}
    </button>
  );
}
