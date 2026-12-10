"use client";

import { useState } from "react";
import { useInvText } from "./InvLang";

/** copiedLabel: chữ sau khi chép, cho nút dùng ngoài thiệp (khu quản lý theo nút VI / EN) */
export function CopyButton({ text, label, copiedLabel, className = "" }: {
  text: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
}) {
  const tx = useInvText();
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className={`mt-3 rounded-full border border-current px-4 py-1.5 text-xs transition hover:opacity-70 ${className}`}
    >
      {copied ? (copiedLabel ?? tx.copied) : (label ?? tx.copyAccount)}
    </button>
  );
}
