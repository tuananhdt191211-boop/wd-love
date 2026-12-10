"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Icon } from "@/components/MenuIcon";
import { BlogBody } from "@/lib/blog-markdown";
import { TRANSLATE_COPY, type TranslateKind, type TranslateTarget } from "@/lib/translate";

/*
 * Nút "Dịch" dưới nội dung công khai (bài blog, bài Cộng đồng, giới thiệu Studio): bấm thì hỏi /api/ai/dich
 * và thay nội dung gốc (children, server render) bằng bản dịch; "Xem bản gốc" đổi lại.
 * Nút chỉ hiện khi admin đã bật Trợ lý AI (hỏi một lần cho cả trang).
 */

let enabled: boolean | null = null;
let asking: Promise<void> | null = null;
const listeners = new Set<() => void>();

function subscribe(fn: () => void) {
  listeners.add(fn);
  asking ??= fetch("/api/ai/dich")
    .then((r) => (r.ok ? r.json() : { enabled: false }))
    .catch(() => ({ enabled: false }))
    .then((j: { enabled?: boolean }) => {
      enabled = !!j.enabled;
      listeners.forEach((l) => l());
    });
  return () => listeners.delete(fn);
}

/** Trợ lý AI có bật không (null khi chưa biết) */
export function useAiEnabled() {
  return useSyncExternalStore(
    subscribe,
    () => enabled,
    () => null,
  );
}

type Variant = "blog" | "post" | "bio";

export function Translatable({
  kind,
  id,
  target,
  variant,
  children,
  className = "",
}: {
  kind: TranslateKind;
  id: string;
  target: TranslateTarget;
  variant: Variant;
  children: ReactNode;
  className?: string;
}) {
  const on = useAiEnabled();
  const [fields, setFields] = useState<Record<string, string> | null>(null);
  const [showing, setShowing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const copy = TRANSLATE_COPY[target];

  const translate = async () => {
    if (fields) return setShowing(true);
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/ai/dich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, id, target }),
      });
      const j = (await r.json().catch(() => ({}))) as { fields?: Record<string, string>; error?: string };
      if (!r.ok || !j.fields) throw new Error(j.error || "Không dịch được, thử lại sau");
      setFields(j.fields);
      setShowing(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không dịch được, thử lại sau");
    } finally {
      setBusy(false);
    }
  };

  const button = (
    <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
      {showing ? (
        <>
          <span className="inline-flex items-center gap-1 text-stone-500">
            <Icon name="translate" /> {copy.note}
          </span>
          <button type="button" onClick={() => setShowing(false)} className="font-semibold text-rose-600 hover:underline">
            {copy.original}
          </button>
        </>
      ) : (
        <button type="button" onClick={translate} disabled={busy} className="inline-flex items-center gap-1 font-semibold text-rose-600 hover:underline disabled:opacity-60">
          <Icon name="translate" /> {busy ? copy.loading : copy.button}
        </button>
      )}
      {error && !showing && <span className="text-red-600">{error}</span>}
    </p>
  );

  return (
    <div className={className} lang={showing ? target : undefined}>
      {showing && fields ? <Translated variant={variant} fields={fields} /> : children}
      {on && button}
    </div>
  );
}

function Translated({ variant, fields }: { variant: Variant; fields: Record<string, string> }) {
  if (variant === "blog") {
    return (
      <>
        {fields.title && <h2 className="mb-3 text-2xl font-semibold leading-snug text-stone-900">{fields.title}</h2>}
        {fields.excerpt && <p className="mb-8 text-lg leading-relaxed text-stone-500">{fields.excerpt}</p>}
        {fields.body && <BlogBody body={fields.body} />}
      </>
    );
  }
  if (variant === "post") {
    return (
      <>
        {fields.title && <p className="mt-3 text-lg font-semibold leading-snug text-stone-900">{fields.title}</p>}
        {fields.body && <p className="mt-2 whitespace-pre-line break-words text-[15px] leading-relaxed text-stone-800">{fields.body}</p>}
      </>
    );
  }
  return fields.bio ? <p className="mt-4 whitespace-pre-line break-words leading-relaxed text-stone-700">{fields.bio}</p> : null;
}
