"use client";

import { startTransition, useActionState, useState, type ReactNode } from "react";
import { saveBooking } from "@/app/actions/booking";
import { BOOKING_LIMITS } from "@/lib/booking";
import type { FormState } from "@/lib/validation";

export type BookingInitial = {
  id?: string;
  isBlock: boolean;
  title: string;
  service: string;
  clientName: string;
  clientPhone: string;
  location: string;
  startDate: string;
  endDate: string;
  allDay: boolean;
  startTime: string;
  endTime: string;
  priceVnd: string;
  depositVnd: string;
  depositPaid: boolean;
  note: string;
  /** Yêu cầu của khách: chỉ đọc */
  clientNote?: string | null;
};

function Field({ label, error, hint, children, className = "" }: { label: string; error?: string[]; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{label}</span>
      {children}
      {error?.length ? <span className="mt-1 block text-xs text-red-600">{error[0]}</span> : hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

/** Thêm / sửa lịch hẹn hoặc khoảng bận riêng. services: gợi ý loại việc từ chuyên môn của Studio */
export function BookingForm({ initial, services }: { initial: BookingInitial; services: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveBooking, {});
  const sv = state.values as Record<string, string> | undefined;
  const flag = (k: keyof BookingInitial) => (sv ? sv[k] === "on" : !!initial[k]);
  const val = (k: keyof BookingInitial) => (sv ? (sv[k] ?? "") : String(initial[k] ?? ""));
  const [isBlock, setIsBlock] = useState(flag("isBlock"));
  const [allDay, setAllDay] = useState(flag("allDay"));
  const e = state.errors ?? {};
  const conflict = sv?.conflict === "1";

  return (
    <form
      // Gọi action trong transition: React không reset form khi có lỗi
      onSubmit={(ev) => {
        ev.preventDefault();
        const data = new FormData(ev.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-4"
    >
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      {isBlock && <input type="hidden" name="isBlock" value="on" />}

      {!initial.id && (
        <div className="ui-seg flex text-sm" role="tablist">
          <button type="button" aria-pressed={!isBlock} onClick={() => setIsBlock(false)} className="flex-1">
            📸 Lịch hẹn
          </button>
          <button type="button" aria-pressed={isBlock} onClick={() => setIsBlock(true)} className="flex-1">
            ⛔ Bận riêng
          </button>
        </div>
      )}

      {state.message && !state.ok && (
        <p className={`rounded-xl px-4 py-3 text-sm ${conflict ? "bg-amber-50 text-amber-900 ring-1 ring-amber-200" : "bg-red-50 text-red-700"}`}>{state.message}</p>
      )}
      {conflict && (
        <label className="flex items-center gap-2 rounded-xl bg-amber-50/60 px-4 py-2 text-sm font-semibold text-amber-900">
          <input type="checkbox" name="force" className="h-4 w-4 accent-amber-600" /> Vẫn lưu dù trùng lịch
        </label>
      )}

      {initial.clientNote && (
        <p className="rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-900">
          <b>Khách nhắn:</b> {initial.clientNote}
        </p>
      )}

      {!isBlock && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tên khách" error={e.clientName}>
            <input name="clientName" defaultValue={val("clientName")} maxLength={80} className="field-input" placeholder="VD: Tuấn & Lan" />
          </Field>
          <Field label="Số điện thoại / Zalo" error={e.clientPhone}>
            <input name="clientPhone" defaultValue={val("clientPhone")} inputMode="tel" className="field-input" placeholder="0901 234 567" />
          </Field>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={isBlock ? "Lý do (chỉ bạn thấy)" : "Tên lịch"} error={e.title} hint={isBlock ? undefined : "Để trống thì dùng tên khách"}>
          <input name="title" defaultValue={val("title")} maxLength={BOOKING_LIMITS.title} className="field-input" placeholder={isBlock ? "VD: Nghỉ phép, đi du lịch" : "VD: Pre-wedding Đà Lạt"} />
        </Field>
        {!isBlock && (
          <Field label="Loại việc" error={e.service}>
            <input name="service" list="booking-services" defaultValue={val("service")} maxLength={80} className="field-input" placeholder="VD: Chụp phóng sự cưới" />
            <datalist id="booking-services">
              {services.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </Field>
        )}
      </div>

      <div className="rounded-2xl bg-stone-50 p-4">
        <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">
          <input type="checkbox" name="allDay" checked={allDay} onChange={(ev) => setAllDay(ev.target.checked)} className="h-4 w-4 accent-rose-500" />
          Cả ngày
        </label>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Từ ngày" error={e.startDate}>
            <input type="date" name="startDate" defaultValue={val("startDate")} required className="field-input" />
          </Field>
          {!allDay && (
            <Field label="Giờ bắt đầu" error={e.startTime}>
              <input type="time" name="startTime" defaultValue={val("startTime")} step={900} className="field-input" />
            </Field>
          )}
          <Field label="Đến ngày" error={e.endDate} hint="Trống = cùng ngày">
            <input type="date" name="endDate" defaultValue={val("endDate")} className="field-input" />
          </Field>
          {!allDay && (
            <Field label="Giờ kết thúc" error={e.endTime} hint="Trống = +2 giờ">
              <input type="time" name="endTime" defaultValue={val("endTime")} step={900} className="field-input" />
            </Field>
          )}
        </div>
      </div>

      {!isBlock && (
        <>
          <Field label="Địa điểm" error={e.location}>
            <input name="location" defaultValue={val("location")} maxLength={200} className="field-input" placeholder="VD: Nhà hàng Riverside, Q.7" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Giá (đồng)" error={e.priceVnd}>
              <input name="priceVnd" defaultValue={val("priceVnd")} inputMode="numeric" className="field-input" placeholder="8000000" />
            </Field>
            <Field label="Tiền cọc (đồng)" error={e.depositVnd}>
              <input name="depositVnd" defaultValue={val("depositVnd")} inputMode="numeric" className="field-input" placeholder="2000000" />
            </Field>
            <label className="flex items-end gap-2 pb-3 text-sm font-semibold text-stone-700">
              <input type="checkbox" name="depositPaid" defaultChecked={flag("depositPaid")} className="h-4 w-4 accent-emerald-600" />
              Đã nhận cọc
            </label>
          </div>
        </>
      )}

      <Field label="Ghi chú riêng" error={e.note} hint="Chỉ bạn thấy: concept, ê-kíp, đồ cần mang…">
        <textarea name="note" defaultValue={val("note")} rows={3} maxLength={BOOKING_LIMITS.text} className="field-input resize-y" />
      </Field>

      <button type="submit" disabled={pending} className="btn-primary w-full justify-center">
        {pending ? "Đang lưu…" : initial.id ? "Lưu thay đổi" : isBlock ? "Chặn khoảng thời gian này" : "Thêm vào lịch"}
      </button>
    </form>
  );
}
