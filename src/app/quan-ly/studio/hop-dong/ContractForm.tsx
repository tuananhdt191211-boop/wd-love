"use client";

import { startTransition, useActionState, useState, type ReactNode } from "react";
import { saveContract } from "@/app/actions/contracts";
import { formatVnd, parseMoney } from "@/lib/booking";
import { CONTRACT_LIMITS, PAYMENT_PRESETS, splitPayments, subtotalOf, vndInWords } from "@/lib/contracts";
import type { FormState } from "@/lib/validation";

export type ContractInitial = {
  id?: string;
  bookingId?: string;
  title: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  clientAddress: string;
  workDateText: string;
  location: string;
  items: { name: string; details?: string; qty: number; priceVnd: number }[];
  discountVnd: number;
  payments: { id?: string; label: string; amountVnd: number; dueDate?: string; paid?: boolean }[];
  terms: string;
  signed?: boolean;
};

export type PackageOption = { id: string; name: string; priceVnd: number; details: string | null };

type ItemRow = { key: number; name: string; details: string; qty: string; price: string };
type PayRow = { key: number; id?: string; label: string; amount: string; dueDate: string; paid?: boolean };

let seq = 0;
const k = () => ++seq;
const money = (s: string) => {
  const n = parseMoney(s);
  return n == null || Number.isNaN(n) ? 0 : n;
};
const short = (n: number) => (n ? String(n) : "");

function Field({ label, error, hint, children, className = "" }: { label: string; error?: string[]; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{label}</span>
      {children}
      {error?.length ? <span className="mt-1 block text-xs text-red-600">{error[0]}</span> : hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

function Step({ n, title, children, hint }: { n: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="card !p-4 sm:!p-6">
      <h2 className="flex items-center gap-2.5 font-bold">
        <span className="grid h-7 w-7 shrink-0 place-content-center rounded-full bg-rose-500 text-xs text-white">{n}</span>
        {title}
      </h2>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

/**
 * Lập / sửa hợp đồng, làm cho điện thoại: chọn gói một chạm, gõ tiền tắt ("8tr", "800k"),
 * chia đợt theo mẫu (cọc 30%, 50%, 3 đợt…), tổng các đợt luôn được đối chiếu với tổng hợp đồng.
 */
export function ContractForm({ initial, packages }: { initial: ContractInitial; packages: PackageOption[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveContract, {});
  const sv = state.values as Record<string, string> | undefined;
  const val = (key: keyof ContractInitial) => (sv ? (sv[key] ?? "") : String(initial[key] ?? ""));
  const e = state.errors ?? {};

  const [items, setItems] = useState<ItemRow[]>(() =>
    initial.items.length
      ? initial.items.map((i) => ({ key: k(), name: i.name, details: i.details ?? "", qty: String(i.qty), price: short(i.priceVnd) }))
      : [],
  );
  const [discount, setDiscount] = useState(short(initial.discountVnd));
  const [pays, setPays] = useState<PayRow[]>(() =>
    initial.payments.map((p) => ({ key: k(), id: p.id, label: p.label, amount: short(p.amountVnd), dueDate: p.dueDate ?? "", paid: p.paid })),
  );

  const itemData = items.map((i) => ({ name: i.name.trim(), details: i.details.trim() || undefined, qty: Math.max(1, Math.round(Number(i.qty) || 1)), priceVnd: money(i.price) }));
  const subtotal = subtotalOf(itemData);
  const total = Math.max(0, subtotal - money(discount));
  const paySum = pays.reduce((s, p) => s + money(p.amount), 0);
  const payData = pays.map((p) => ({ id: p.id, label: p.label.trim(), amountVnd: money(p.amount), dueDate: p.dueDate }));

  const setItem = (key: number, patch: Partial<ItemRow>) => setItems((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const setPay = (key: number, patch: Partial<PayRow>) => setPays((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const addPackage = (p: PackageOption) =>
    setItems((rows) => [...rows, { key: k(), name: p.name, details: p.details ?? "", qty: "1", price: String(p.priceVnd) }].slice(0, CONTRACT_LIMITS.items));
  const applyPreset = (rows: readonly (readonly [string, number])[]) =>
    setPays((old) => splitPayments(total, rows).map((r, i) => ({ key: k(), id: old[i]?.id, label: r.label, amount: String(r.amountVnd), dueDate: old[i]?.dueDate ?? "", paid: old[i]?.paid })));
  const fixLast = () =>
    setPays((rows) => {
      if (!rows.length) return rows;
      const rest = rows.slice(0, -1).reduce((s, p) => s + money(p.amount), 0);
      return rows.map((r, i) => (i === rows.length - 1 ? { ...r, amount: String(Math.max(0, total - rest)) } : r));
    });

  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        const data = new FormData(ev.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-5 pb-24"
    >
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      {initial.bookingId && <input type="hidden" name="bookingId" value={initial.bookingId} />}
      <input type="hidden" name="items" value={JSON.stringify(itemData)} />
      <input type="hidden" name="payments" value={JSON.stringify(payData)} />

      {initial.signed && (
        <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">
          Khách đã ký hợp đồng này. Nếu bạn đổi nội dung (hạng mục, tiền, điều khoản…), chữ ký sẽ bị gỡ và khách cần ký lại bản mới.
        </p>
      )}
      {state.message && !state.ok && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">{state.message}</p>}

      <Step n={1} title="Khách hàng">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Họ tên khách (Bên B)" error={e.clientName}>
            <input name="clientName" defaultValue={val("clientName")} required maxLength={100} className="field-input" placeholder="VD: Nguyễn Thu Hà" />
          </Field>
          <Field label="Số điện thoại" error={e.clientPhone}>
            <input name="clientPhone" defaultValue={val("clientPhone")} inputMode="tel" className="field-input" placeholder="0901234567" />
          </Field>
          <Field label="Email (không bắt buộc)" error={e.clientEmail}>
            <input name="clientEmail" type="email" defaultValue={val("clientEmail")} className="field-input" placeholder="ten@gmail.com" />
          </Field>
          <Field label="Địa chỉ (không bắt buộc)" error={e.clientAddress}>
            <input name="clientAddress" defaultValue={val("clientAddress")} maxLength={200} className="field-input" />
          </Field>
        </div>
      </Step>

      <Step n={2} title="Công việc">
        <Field label="Tên hợp đồng" error={e.title}>
          <input name="title" defaultValue={val("title")} required maxLength={160} className="field-input" />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Ngày làm việc" error={e.workDateText} hint="VD: Thứ Bảy, 18/12/2026 · 07:00 – 11:30">
            <input name="workDateText" defaultValue={val("workDateText")} maxLength={120} className="field-input" />
          </Field>
          <Field label="Địa điểm" error={e.location}>
            <input name="location" defaultValue={val("location")} maxLength={200} className="field-input" placeholder="VD: Nhà hàng Riverside, Q.7" />
          </Field>
        </div>
      </Step>

      <Step n={3} title="Hạng mục & giá" hint="Chọn gói có sẵn hoặc tự thêm dòng. Gõ tiền tắt: 8tr, 800k.">
        {packages.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {packages.map((p) => (
              <button key={p.id} type="button" onClick={() => addPackage(p)} className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100">
                ＋ {p.name} · {formatVnd(p.priceVnd)}
              </button>
            ))}
          </div>
        )}
        <ul className="space-y-3">
          {items.map((it, i) => (
            <li key={it.key} className="rounded-2xl bg-stone-50 p-3 ring-1 ring-stone-200/70">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-stone-500">Hạng mục {i + 1}</span>
                <button type="button" onClick={() => setItems((rows) => rows.filter((r) => r.key !== it.key))} className="text-xs font-semibold text-stone-500 hover:text-red-600">
                  Xóa
                </button>
              </div>
              <input value={it.name} onChange={(ev) => setItem(it.key, { name: ev.target.value })} maxLength={160} className="field-input mt-1.5" placeholder="VD: Gói chụp pre-wedding Đà Lạt" aria-label="Tên hạng mục" />
              <textarea
                value={it.details}
                onChange={(ev) => setItem(it.key, { details: ev.target.value })}
                rows={2}
                maxLength={600}
                className="field-input mt-2 resize-y text-sm"
                placeholder="Chi tiết (mỗi dòng một ý): 2 concept, 50 ảnh chỉnh…"
                aria-label="Chi tiết hạng mục"
              />
              <div className="mt-2 grid grid-cols-[5rem_minmax(0,1fr)] gap-2">
                <input value={it.qty} onChange={(ev) => setItem(it.key, { qty: ev.target.value.replace(/\D/g, "") })} inputMode="numeric" className="field-input" aria-label="Số lượng" placeholder="SL" />
                <input value={it.price} onChange={(ev) => setItem(it.key, { price: ev.target.value })} inputMode="text" className="field-input" placeholder="Đơn giá: 8tr" aria-label="Đơn giá" />
              </div>
              {money(it.price) > 0 && (
                <p className="mt-1 text-right text-xs text-stone-500">
                  = {formatVnd(Math.max(1, Number(it.qty) || 1) * money(it.price))}
                </p>
              )}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setItems((rows) => [...rows, { key: k(), name: "", details: "", qty: "1", price: "" }].slice(0, CONTRACT_LIMITS.items))}
          className="w-full rounded-2xl border border-dashed border-stone-300 py-3 text-sm font-semibold text-stone-600 hover:border-rose-300 hover:text-rose-600"
        >
          ＋ Thêm hạng mục
        </button>
        {e.items && <p className="text-xs text-red-600">{e.items[0]}</p>}
        <div className="grid grid-cols-[minmax(0,1fr)_10rem] items-center gap-3 rounded-2xl bg-white p-3 text-sm ring-1 ring-stone-200">
          <span className="text-stone-600">Cộng</span>
          <span className="text-right font-semibold tabular-nums">{formatVnd(subtotal)}</span>
          <span className="text-stone-600">Giảm giá</span>
          <input name="discountVnd" value={discount} onChange={(ev) => setDiscount(ev.target.value)} className="field-input text-right" placeholder="0" aria-label="Giảm giá" />
          <span className="font-bold">Tổng hợp đồng</span>
          <span className="text-right text-lg font-bold tabular-nums text-rose-600">{formatVnd(total)}</span>
        </div>
        {e.discountVnd && <p className="text-xs text-red-600">{e.discountVnd[0]}</p>}
        {total > 0 && <p className="text-right text-xs italic text-stone-500">Bằng chữ: {vndInWords(total)}</p>}
      </Step>

      <Step n={4} title="Lịch thanh toán" hint="Khách quét mã VietQR của từng đợt, tiền vào thẳng tài khoản của bạn. Bạn bấm “Đã nhận” khi tiền về.">
        <div className="flex flex-wrap gap-1.5">
          {PAYMENT_PRESETS.map((p) => (
            <button key={p.key} type="button" disabled={!total} onClick={() => applyPreset(p.rows)} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 ring-1 ring-stone-200 hover:ring-rose-300 disabled:opacity-50">
              {p.label}
            </button>
          ))}
        </div>
        <ul className="space-y-3">
          {pays.map((p, i) => (
            <li key={p.key} className="rounded-2xl bg-stone-50 p-3 ring-1 ring-stone-200/70">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-stone-500">
                  Đợt {i + 1}
                  {p.paid && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-700">Đã nhận</span>}
                </span>
                {pays.length > 1 && (
                  <button type="button" onClick={() => setPays((rows) => rows.filter((r) => r.key !== p.key))} className="text-xs font-semibold text-stone-500 hover:text-red-600">
                    Xóa
                  </button>
                )}
              </div>
              <input value={p.label} onChange={(ev) => setPay(p.key, { label: ev.target.value })} maxLength={120} className="field-input mt-1.5" placeholder="VD: Đặt cọc giữ lịch" aria-label="Tên đợt" />
              <div className="mt-2 grid grid-cols-2 gap-2">
                <input value={p.amount} onChange={(ev) => setPay(p.key, { amount: ev.target.value })} className="field-input" placeholder="Số tiền: 3tr" aria-label="Số tiền" />
                <input type="date" value={p.dueDate} onChange={(ev) => setPay(p.key, { dueDate: ev.target.value })} className="field-input" aria-label="Hạn thanh toán" />
              </div>
              {money(p.amount) > 0 && <p className="mt-1 text-right text-xs text-stone-500">{formatVnd(money(p.amount))}</p>}
            </li>
          ))}
        </ul>
        {pays.length < CONTRACT_LIMITS.payments && (
          <button
            type="button"
            onClick={() => setPays((rows) => [...rows, { key: k(), label: "", amount: String(Math.max(0, total - paySum) || ""), dueDate: "" }])}
            className="w-full rounded-2xl border border-dashed border-stone-300 py-3 text-sm font-semibold text-stone-600 hover:border-rose-300 hover:text-rose-600"
          >
            ＋ Thêm đợt
          </button>
        )}
        {pays.length > 0 && paySum !== total && (
          <p className="flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-amber-200">
            Tổng các đợt {formatVnd(paySum)} ≠ tổng hợp đồng {formatVnd(total)}.
            <button type="button" onClick={fixLast} className="font-semibold text-rose-600 underline">
              Dồn phần chênh vào đợt cuối
            </button>
          </p>
        )}
        {!pays.length && total > 0 && <p className="text-xs text-stone-500">Chọn một mẫu chia đợt ở trên.</p>}
        {e.payments && <p className="text-xs text-red-600">{e.payments[0]}</p>}
      </Step>

      <Step n={5} title="Điều khoản" hint="Lấy từ mẫu của bạn (sửa ở Cài đặt hợp đồng). Sửa riêng cho khách này ngay tại đây.">
        <Field label="Điều khoản" error={e.terms}>
          <textarea name="terms" defaultValue={val("terms")} rows={12} maxLength={CONTRACT_LIMITS.terms} className="field-input resize-y text-sm leading-relaxed" />
        </Field>
        <p className="text-xs text-stone-500">Đây là mẫu tham khảo, không thay cho tư vấn pháp lý. Hợp đồng ký online có giá trị như văn bản giữa hai bên (Luật Giao dịch điện tử).</p>
      </Step>

      <div className="above-tabbar sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white/95 p-2.5 pl-4 shadow-lg">
        <div className="min-w-0 text-sm">
          <p className="truncate text-xs text-stone-500">Tổng hợp đồng</p>
          <p className="font-bold tabular-nums text-rose-600">{formatVnd(total)}</p>
        </div>
        <button disabled={pending} className="btn-primary shrink-0 !px-6 !py-2.5">
          {pending ? "Đang lưu…" : initial.id ? "Lưu hợp đồng" : "Tạo hợp đồng"}
        </button>
      </div>
    </form>
  );
}
