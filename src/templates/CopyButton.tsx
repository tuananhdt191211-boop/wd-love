"use client";

import { useState } from "react";
import { useInvText } from "./InvLang";

export function CopyButton({ text, label, className = "" }: {
  text: string;
  label?: string;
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
      {copied ? tx.copied : (label ?? tx.copyAccount)}
    </button>
  );
}
