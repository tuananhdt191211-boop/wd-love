"use client";

import { useState, useTransition } from "react";
import { deleteBooking, setBookingStatus } from "@/app/actions/booking";
import type { BookingStatusKey } from "@/lib/booking";

const btn = "rounded-lg border px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50";

/** Nút theo trạng thái: xác nhận (báo trùng lịch), xong, hủy kèm lý do, mở lại, xóa */
export function BookingActions({ id, status, isBlock }: { id: string; status: BookingStatusKey; isBlock: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ text: string; conflict?: boolean } | null>(null);

  const run = (s: "CONFIRMED" | "DONE" | "CANCELLED", opts: { force?: boolean; reason?: string } = {}) =>
    start(async () => {
      const r = await setBookingStatus(id, s, opts);
      setMsg(r.ok ? null : { text: r.message ?? "Có lỗi, thử lại.", conflict: r.conflict });
    });

  const cancel = (label: string) => {
    const reason = prompt(`${label} — lý do (không bắt buộc):`, "");
    if (reason !== null) run("CANCELLED", { reason });
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {!isBlock && status === "REQUEST" && (
          <>
            <button disabled={pending} onClick={() => run("CONFIRMED")} className={`${btn} border-emerald-500 bg-emerald-600 text-white hover:bg-emerald-700`}>
              ✓ Xác nhận
            </button>
            <button disabled={pending} onClick={() => cancel("Từ chối")} className={`${btn} border-rose-300 text-rose-700 hover:bg-rose-50`}>
              Từ chối
            </button>
          </>
        )}
        {!isBlock && status === "CONFIRMED" && (
          <>
            <button disabled={pending} onClick={() => run("DONE")} className={`${btn} border-sky-300 text-sky-800 hover:bg-sky-50`}>
              Đã xong
            </button>
            <button disabled={pending} onClick={() => cancel("Hủy lịch")} className={`${btn} border-rose-300 text-rose-700 hover:bg-rose-50`}>
              Hủy lịch
            </button>
          </>
        )}
        {!isBlock && (status === "DONE" || status === "CANCELLED") && (
          <button disabled={pending} onClick={() => run("CONFIRMED")} className={`${btn} border-stone-300 text-stone-700 hover:border-stone-500`}>
            Mở lại
          </button>
        )}
        <button
          disabled={pending}
          onClick={() => confirm("Xóa hẳn lịch này?") && start(() => deleteBooking(id))}
          className={`${btn} border-stone-200 text-stone-500 hover:text-red-600`}
        >
          Xóa
        </button>
      </div>
      {msg && (
        <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
          {msg.text}
          {msg.conflict && (
            <button disabled={pending} onClick={() => run("CONFIRMED", { force: true })} className="ml-2 font-semibold underline">
              Vẫn xác nhận
            </button>
          )}
        </div>
      )}
    </div>
  );
}
