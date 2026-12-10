"use client";

import { useActionState, useState, useTransition } from "react";
import { deletePackage, saveContractSettings, savePackage } from "@/app/actions/contracts";
import { formatVnd } from "@/lib/booking";
import { CONTRACT_LIMITS } from "@/lib/contracts";
import { BANKS } from "@/lib/vietqr";
import type { PackageOption } from "./ContractForm";
import { Icon } from "@/components/MenuIcon";

const err = (e?: string[]) => (e?.length ? <span className="mt-1 block text-xs text-red-600">{e[0]}</span> : null);

/** Tài khoản nhận tiền + thông tin in trên hợp đồng + điều khoản mặc định */
export function ContractSettingsForm({
  initial,
}: {
  initial: { bankBin: string; bankAccountNo: string; bankAccountName: string; contractPhone: string; contractAddress: string; contractTerms: string; defaultTerms: string };
}) {
  const [state, action, pending] = useActionState(saveContractSettings, {});
  const v = (state.values as Record<string, string> | undefined) ?? {};
  const val = (k: keyof typeof initial) => v[k] ?? initial[k];
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-5">
      <fieldset className="space-y-3">
        <legend className="font-bold"><Icon name="bank" /> Tài khoản nhận tiền</legend>
        <p className="text-xs text-stone-500">Mã VietQR trên hợp đồng chuyển thẳng vào tài khoản này, đúng số tiền và nội dung từng đợt. Web không giữ tiền của bạn.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">Ngân hàng</span>
            <select name="bankBin" defaultValue={val("bankBin")} className="field-input">
              <option value="">— Chọn ngân hàng —</option>
              {BANKS.map((b) => (
                <option key={b.bin} value={b.bin}>
                  {b.name}
                </option>
              ))}
            </select>
            {err(e.bankBin)}
          </label>
          <label className="block">
            <span className="field-label">Số tài khoản</span>
            <input name="bankAccountNo" defaultValue={val("bankAccountNo")} inputMode="numeric" className="field-input" placeholder="VD: 0123456789" />
            {err(e.bankAccountNo)}
          </label>
        </div>
        <label className="block">
          <span className="field-label">Tên chủ tài khoản</span>
          <input name="bankAccountName" defaultValue={val("bankAccountName")} className="field-input uppercase" placeholder="VD: NGUYEN VAN A" />
          {err(e.bankAccountName)}
        </label>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-bold"><Icon name="id" /> Thông tin Bên A trên hợp đồng</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">Số điện thoại</span>
            <input name="contractPhone" defaultValue={val("contractPhone")} inputMode="tel" className="field-input" />
            {err(e.contractPhone)}
          </label>
          <label className="block">
            <span className="field-label">Địa chỉ</span>
            <input name="contractAddress" defaultValue={val("contractAddress")} maxLength={200} className="field-input" />
            {err(e.contractAddress)}
          </label>
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="font-bold"><Icon name="contract" /> Điều khoản mặc định</legend>
        <p className="text-xs text-stone-500">Mỗi hợp đồng mới lấy điều khoản này (sửa riêng từng khách được). Để trống = dùng mẫu của web.</p>
        <textarea name="contractTerms" defaultValue={val("contractTerms") || initial.defaultTerms} rows={10} maxLength={CONTRACT_LIMITS.terms} className="field-input resize-y text-sm leading-relaxed" />
        {err(e.contractTerms)}
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="btn-primary !px-6 !py-2.5">
          {pending ? "Đang lưu…" : "Lưu cài đặt"}
        </button>
        {state.message && <span className={`text-sm ${state.ok ? "text-emerald-700" : "text-red-600"}`}>{state.message}</span>}
      </div>
    </form>
  );
}

function PackageEditor({ pkg, onDone }: { pkg?: PackageOption; onDone: () => void }) {
  const [state, action, pending] = useActionState(async (prev: Parameters<typeof savePackage>[0], fd: FormData) => {
    const r = await savePackage(prev, fd);
    if (r.ok) onDone();
    return r;
  }, {});
  const v = (state.values as Record<string, string> | undefined) ?? {};
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-3 rounded-2xl bg-stone-50 p-3 ring-1 ring-stone-200">
      {pkg && <input type="hidden" name="id" value={pkg.id} />}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem]">
        <label className="block">
          <span className="field-label">Tên gói</span>
          <input name="name" defaultValue={v.name ?? pkg?.name ?? ""} required maxLength={120} className="field-input" placeholder="VD: Pre-wedding Đà Lạt" />
          {err(e.name)}
        </label>
        <label className="block">
          <span className="field-label">Giá</span>
          <input name="priceVnd" defaultValue={v.priceVnd ?? (pkg ? String(pkg.priceVnd) : "")} className="field-input" placeholder="15tr" />
          {err(e.priceVnd)}
        </label>
      </div>
      <label className="block">
        <span className="field-label">Quyền lợi (mỗi dòng một ý)</span>
        <textarea name="details" defaultValue={v.details ?? pkg?.details ?? ""} rows={3} maxLength={1500} className="field-input resize-y text-sm" placeholder={"2 concept, 1 ngày chụp\n50 ảnh chỉnh màu\n1 album 30x30"} />
      </label>
      {state.message && !state.ok && <p className="text-xs text-red-600">{state.message}</p>}
      <div className="flex gap-2">
        <button disabled={pending} className="btn-primary !px-5 !py-2 text-sm">
          {pending ? "Đang lưu…" : "Lưu gói"}
        </button>
        <button type="button" onClick={onDone} className="btn-secondary !px-5 !py-2 text-sm">
          Hủy
        </button>
      </div>
    </form>
  );
}

/** Gói dịch vụ soạn sẵn: thêm, sửa, xóa */
export function PackageList({ packages }: { packages: PackageOption[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, start] = useTransition();
  return (
    <div className="space-y-3">
      {packages.length === 0 && editing !== "new" && <p className="text-sm text-stone-500">Chưa có gói nào. Tạo gói để lập hợp đồng chỉ bằng một chạm.</p>}
      <ul className="space-y-2">
        {packages.map((p) =>
          editing === p.id ? (
            <li key={p.id}>
              <PackageEditor pkg={p} onDone={() => setEditing(null)} />
            </li>
          ) : (
            <li key={p.id} className="flex items-start justify-between gap-3 rounded-2xl bg-white p-3 ring-1 ring-stone-200">
              <div className="min-w-0">
                <p className="font-semibold text-stone-900">{p.name}</p>
                <p className="text-sm font-semibold text-rose-600">{formatVnd(p.priceVnd)}</p>
                {p.details && <p className="mt-1 whitespace-pre-line text-xs text-stone-500">{p.details}</p>}
              </div>
              <div className="flex shrink-0 gap-3 text-xs font-semibold">
                <button type="button" onClick={() => setEditing(p.id)} className="text-stone-600 hover:text-stone-900">
                  Sửa
                </button>
                <button type="button" disabled={busy} onClick={() => confirm(`Xóa gói “${p.name}”?`) && start(() => deletePackage(p.id))} className="text-stone-500 hover:text-red-600">
                  Xóa
                </button>
              </div>
            </li>
          ),
        )}
      </ul>
      {editing === "new" ? (
        <PackageEditor onDone={() => setEditing(null)} />
      ) : (
        packages.length < CONTRACT_LIMITS.packages && (
          <button type="button" onClick={() => setEditing("new")} className="w-full rounded-2xl border border-dashed border-stone-300 py-3 text-sm font-semibold text-stone-600 hover:border-rose-300 hover:text-rose-600">
            ＋ Thêm gói
          </button>
        )
      )}
    </div>
  );
}
