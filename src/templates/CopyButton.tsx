"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Sao chép số tài khoản", className = "" }: {
  text: string;
  label?: string;
  className?: string;
}) {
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
      {copied ? "✓ Đã sao chép" : label}
    </button>
  );
}
