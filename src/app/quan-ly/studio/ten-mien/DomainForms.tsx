"use client";

import { useActionState, useState, useTransition } from "react";
import { removeStudioDomain, saveStudioDomain, verifyStudioDomain, type DomainState } from "@/app/actions/studio";

export function DomainForm({ current }: { current: string }) {
  const [state, action, pending] = useActionState<DomainState, FormData>(saveStudioDomain, {});
  return (
    <form action={action} className="flex flex-col gap-2 sm:flex-row">
      <input
        name="host"
        defaultValue={current}
        placeholder="album.tenstudio.vn"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        inputMode="url"
        required
        className="field-input min-w-0 flex-1"
      />
      <button className="btn-primary whitespace-nowrap" disabled={pending}>
        {pending ? "Đang lưu…" : current ? "Đổi tên miền" : "Lưu"}
      </button>
      {state.error && <p className="text-sm text-rose-600 sm:basis-full">{state.error}</p>}
    </form>
  );
}

export function DomainActions({ verified }: { verified: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<DomainState>({});
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="btn-primary whitespace-nowrap"
        disabled={pending}
        onClick={() => start(async () => setMsg(await verifyStudioDomain()))}
      >
        {pending ? "Đang kiểm tra DNS…" : verified ? "Kiểm tra lại" : "Kiểm tra & kích hoạt"}
      </button>
      <button
        type="button"
        className="whitespace-nowrap rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-100"
        disabled={pending}
        onClick={() => {
          if (confirm("Gỡ tên miền riêng? Link cũ trên tên miền này sẽ ngừng hoạt động.")) start(() => removeStudioDomain());
        }}
      >
        Gỡ tên miền
      </button>
      {msg.ok && <span className="text-sm font-semibold text-emerald-600">✓ Đã kích hoạt</span>}
    </div>
  );
}
