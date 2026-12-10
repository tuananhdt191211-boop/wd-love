"use client";

import { useState, useTransition } from "react";
import type { AiReview } from "@/lib/ai";
import { Icon } from "@/components/MenuIcon";

const TONE = {
  ok: { label: "AI: ổn", cls: "border-emerald-200 bg-emerald-50 text-emerald-900" },
  review: { label: "AI: nên xem kỹ", cls: "border-amber-200 bg-amber-50 text-amber-900" },
  reject: { label: "AI: nên từ chối", cls: "border-rose-200 bg-rose-50 text-rose-900" },
} as const;

/** Nhận xét AI đã lưu (chỉ để tham khảo, admin quyết định) */
export function AiReviewBox({ review }: { review: AiReview }) {
  const t = TONE[review.verdict];
  return (
    <div className={`mt-3 rounded-xl border px-3 py-2.5 text-sm ${t.cls}`}>
      <p className="font-semibold">
        <Icon name="bot" /> {t.label}
        <span className="ml-2 text-xs font-normal opacity-70">
          {review.model} · {new Date(review.at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" })}
        </span>
      </p>
      {review.reasons.length > 0 && (
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px]">
          {review.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
      {review.suggestion && <p className="mt-1.5 text-[13px] italic">Gợi ý: {review.suggestion}</p>}
      {review.note && <p className="mt-1.5 text-xs opacity-80">{review.note}</p>}
    </div>
  );
}

/** Nút gọi AI kiểm tra (server action trả { error? }), hiện lỗi ngay dưới nút */
export function AiReviewButton({ action, label = "AI kiểm tra" }: { action: () => Promise<{ error?: string; done?: number }>; label?: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setMsg(null);
            const r = await action();
            if (r.error) setMsg(r.error);
            else if (r.done !== undefined) setMsg(r.done ? `Đã kiểm tra ${r.done} bài` : "Không còn bài nào chưa kiểm tra");
          })
        }
        className="rounded-lg border border-violet-300 bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-800 transition hover:bg-violet-100 disabled:opacity-50"
      >
        {pending ? "AI đang đọc…" : label}
      </button>
      {msg && <span className="mt-1 text-xs text-stone-600">{msg}</span>}
    </span>
  );
}
