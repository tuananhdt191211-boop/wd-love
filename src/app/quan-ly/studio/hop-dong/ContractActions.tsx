"use client";

import { useState, useTransition } from "react";
import { deleteContract, markContractSent, setContractCancelled, setPaymentPaid } from "@/app/actions/contracts";
import { Icon } from "@/components/MenuIcon";

/** Gửi link ký cho khách: điện thoại mở bảng chia sẻ (Zalo, Messenger…), máy tính chép tin nhắn */
export function ShareContract({ id, link, message }: { id: string; link: string; message: string }) {
  const [done, setDone] = useState<"" | "shared" | "copied" | "link">("");
  const [, start] = useTransition();
  const sent = () => start(() => markContractSent(id));
  const share = async () => {
    const touch = matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) {
      try {
        await navigator.share({ text: message });
        setDone("shared");
        sent();
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    await navigator.clipboard?.writeText(message);
    setDone("copied");
    sent();
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={share} className="btn-primary !px-5 !py-2.5 text-sm">
        <Icon name="share" /> Gửi khách ký
      </button>
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard?.writeText(link);
          setDone("link");
          sent();
        }}
        className="btn-secondary !px-4 !py-2.5 text-sm"
      >
        <Icon name="link" /> Chép link
      </button>
      {done && (
        <span className="text-xs font-semibold text-emerald-700">
          {done === "shared" ? "✓ Đã mở bảng chia sẻ" : done === "copied" ? "✓ Đã chép tin nhắn, dán vào Zalo gửi khách" : "✓ Đã chép link"}
        </span>
      )}
    </div>
  );
}

/** Một chạm: đợt này đã nhận / chưa nhận tiền */
export function PaidToggle({ id, paid }: { id: string; paid: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => setPaymentPaid(id, !paid))}
      className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${paid ? "bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200" : "bg-white text-stone-700 ring-1 ring-stone-300 hover:ring-emerald-400"}`}
    >
      {pending ? "…" : paid ? "✓ Đã nhận" : "Đánh dấu đã nhận"}
    </button>
  );
}

export function DangerActions({ id, cancelled }: { id: string; cancelled: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap gap-4 text-xs font-semibold">
      <button
        type="button"
        disabled={pending}
        onClick={() => (cancelled || confirm("Hủy hợp đồng này? Khách sẽ thấy hợp đồng đã hủy và không ký được nữa.")) && start(() => setContractCancelled(id, !cancelled))}
        className="text-amber-700 hover:underline"
      >
        {cancelled ? "Mở lại hợp đồng" : "Hủy hợp đồng"}
      </button>
      <button type="button" disabled={pending} onClick={() => confirm("Xóa hẳn hợp đồng này? Không khôi phục được.") && start(() => deleteContract(id))} className="text-stone-500 hover:text-red-600">
        Xóa hẳn
      </button>
    </div>
  );
}
