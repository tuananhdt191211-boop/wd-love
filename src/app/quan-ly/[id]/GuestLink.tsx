"use client";

import { useState } from "react";
import { SIDE_PARAM, type Side } from "@/lib/events";
import { CopyButton } from "@/templates/CopyButton";

/**
 * Tạo link mời riêng: có tên khách (bìa thiệp ghi "Trân trọng kính mời {tên}") và/hoặc chỉ cho khách một bên
 * (?ben=nha-trai | nha-gai) khi hai họ tổ chức lễ khác ngày, khác nơi.
 * `sides`: các bên đang có lễ riêng; rỗng thì không hiện lựa chọn bên.
 */
export function GuestLink({ baseUrl, sides = [] }: { baseUrl: string; sides?: Exclude<Side, "both">[] }) {
  const [name, setName] = useState("");
  const [side, setSide] = useState<Exclude<Side, "both"> | "">("");
  const params = new URLSearchParams();
  if (side) params.set("ben", SIDE_PARAM[side]);
  if (name.trim()) params.set("khach", name.trim());
  const query = params.toString();
  const url = query ? `${baseUrl}?${query}` : baseUrl;

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="block">
          <span className="field-label">Tên khách mời</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="VD: Anh Nam và gia đình"
            className="field-input"
          />
        </label>
        {sides.length > 0 && (
          <label className="block">
            <span className="field-label">Khách của</span>
            <select value={side} onChange={(e) => setSide(e.target.value as typeof side)} className="field-input">
              <option value="">Cả hai họ (mọi lễ)</option>
              {sides.includes("groom") && <option value="groom">Nhà trai</option>}
              {sides.includes("bride") && <option value="bride">Nhà gái</option>}
            </select>
          </label>
        )}
      </div>
      {side && (
        <p className="mt-2 text-xs text-stone-500">
          Khách mở link này chỉ thấy lễ của {side === "groom" ? "nhà trai" : "nhà gái"} và các lễ chung của hai họ.
        </p>
      )}
      <code className="mt-3 block break-all rounded-lg bg-stone-100 px-3 py-2 text-sm">{url}</code>
      <CopyButton text={url} label="Sao chép link" className="text-brand" />
    </div>
  );
}
