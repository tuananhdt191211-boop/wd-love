"use client";

import { useState } from "react";
import { CopyButton } from "@/templates/CopyButton";

/** Tạo link mời riêng có tên khách: bìa thiệp sẽ ghi "Thân mời {tên}" */
export function GuestLink({ baseUrl }: { baseUrl: string }) {
  const [name, setName] = useState("");
  const url = name.trim() ? `${baseUrl}?khach=${encodeURIComponent(name.trim())}` : baseUrl;

  return (
    <div>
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
      <code className="mt-3 block break-all rounded-lg bg-stone-100 px-3 py-2 text-sm">{url}</code>
      <CopyButton text={url} label="Sao chép link" className="text-brand" />
    </div>
  );
}
