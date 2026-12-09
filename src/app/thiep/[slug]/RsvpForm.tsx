"use client";

import { useActionState } from "react";
import { submitRsvp } from "@/app/actions/wedding";
import { FieldErrors } from "@/components/ui";

const OPTIONS = [
  ["ATTENDING", "Sẽ tham dự"],
  ["MAYBE", "Chưa chắc"],
  ["DECLINED", "Rất tiếc, không thể"],
] as const;

/** Form RSVP dùng màu của mẫu thiệp qua các biến CSS --accent, --text... */
export function RsvpForm({ slug, guestName, guestToken }: { slug: string; guestName?: string; guestToken?: string }) {
  const [state, action, pending] = useActionState(submitRsvp.bind(null, slug), {});
  const e = state.errors ?? {};
  const v = state.values ?? {};

  if (state.ok) {
    return <p className="py-6 text-center text-lg text-[var(--accent)]">{state.message}</p>;
  }

  const input =
    "w-full rounded-lg border border-[var(--muted)]/40 bg-transparent px-3 py-2 outline-none focus:border-[var(--accent)]";

  return (
    <form action={action} className="space-y-4">
      {guestToken && <input type="hidden" name="k" value={guestToken} />}
      <label className="block">
        <span className="mb-1 block text-sm">Họ tên *</span>
        <input name="name" required maxLength={80} defaultValue={v.name ?? guestName} className={input} />
        <FieldErrors errors={e.name} />
      </label>

      <fieldset>
        <legend className="mb-1 text-sm">Bạn sẽ đến chứ? *</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {OPTIONS.map(([value, label]) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="attendance"
                value={value}
                required
                defaultChecked={v.attendance === value}
                className="peer sr-only"
              />
              <span className="block rounded-lg border border-[var(--muted)]/40 px-3 py-2 text-center text-sm transition peer-checked:border-[var(--accent)] peer-checked:bg-[var(--accent)] peer-checked:text-[var(--surface)]">
                {label}
              </span>
            </label>
          ))}
        </div>
        <FieldErrors errors={e.attendance} />
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm">Số người đi cùng (kể cả bạn)</span>
          <input
            name="guestCount"
            type="number"
            min={1}
            max={20}
            defaultValue={v.guestCount ?? "1"}
            className={input}
          />
          <FieldErrors errors={e.guestCount} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm">Số điện thoại</span>
          <input name="phone" type="tel" maxLength={20} defaultValue={v.phone} className={input} />
          <FieldErrors errors={e.phone} />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-sm">Ghi chú riêng cho cô dâu chú rể</span>
        <textarea name="note" rows={3} maxLength={500} defaultValue={v.note} className={input} />
      </label>

      {state.message && <p className="text-sm text-red-600">{state.message}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-[var(--accent)] px-6 py-3 font-semibold text-[var(--surface)] transition hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "Đang gửi…" : "Gửi xác nhận"}
      </button>
    </form>
  );
}
