"use client";

import { useActionState } from "react";
import { saveBookingSettings } from "@/app/actions/booking";
import { BOOKING_LIMITS } from "@/lib/booking";

/** Nhận đặt lịch qua trang Studio: bật/tắt, số lịch tối đa mỗi ngày, lưu ý cho khách */
export function BookingSettings({ initial, profileUrl }: { initial: { enabled: boolean; capacity: number; note: string }; profileUrl: string }) {
  const [state, action, pending] = useActionState(saveBookingSettings, {});
  const v = state.values as Record<string, string> | undefined;
  return (
    <form key={JSON.stringify(v ?? {})} action={action} className="space-y-4">
      <label className="flex items-start gap-3">
        <input type="checkbox" name="bookingEnabled" defaultChecked={v ? v.bookingEnabled === "on" : initial.enabled} className="mt-1 h-4 w-4 accent-rose-500" />
        <span>
          <span className="block text-sm font-semibold text-stone-800">Cho khách đặt lịch ở trang Studio</span>
          <span className="block text-xs text-stone-500">
            Khách thấy lịch trống / kín (không thấy tên khách hay chi tiết) và gửi yêu cầu. Bạn xác nhận ở đây.{" "}
            <a href={profileUrl} className="font-semibold text-rose-600 hover:underline">
              Xem trang →
            </a>
          </span>
        </span>
      </label>
      <label className="block">
        <span className="field-label">Số lịch nhận tối đa mỗi ngày</span>
        <input
          type="number"
          name="dailyCapacity"
          min={BOOKING_LIMITS.capacity[0]}
          max={BOOKING_LIMITS.capacity[1]}
          defaultValue={v?.dailyCapacity ?? initial.capacity}
          className="field-input w-28"
        />
        <span className="mt-1 block text-xs text-stone-500">Ngày đủ số lịch đã xác nhận sẽ hiện “Kín”. Chụp cưới thường là 1.</span>
        {state.errors?.dailyCapacity && <span className="mt-1 block text-xs text-red-600">{state.errors.dailyCapacity[0]}</span>}
      </label>
      <label className="block">
        <span className="field-label">Lưu ý cho khách</span>
        <textarea name="bookingNote" defaultValue={v?.bookingNote ?? initial.note} rows={2} maxLength={300} className="field-input resize-y" placeholder="VD: Cọc 30% để giữ lịch, nhận chụp toàn quốc (phụ phí đi lại)." />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="btn-primary px-5 py-2 text-sm">
          {pending ? "Đang lưu…" : "Lưu cài đặt"}
        </button>
        {state.message && <p className={`text-sm ${state.ok ? "text-emerald-700" : "text-red-600"}`}>{state.message}</p>}
      </div>
    </form>
  );
}
