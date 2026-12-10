"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { unlockAlbumWithPasscode, type StudioActionState } from "@/app/actions/studio";
import { SubmitButton } from "@/components/ui";
import { Icon } from "@/components/MenuIcon";

/** Màn khóa album PASSCODE: nhập đúng mã PIN thì server cấp cookie và trang tải lại với ảnh. */
export function PasscodeGate({ albumId, title, studioName }: { albumId: string; title: string; studioName: string }) {
  const router = useRouter();
  const [state, action] = useActionState<StudioActionState, FormData>(unlockAlbumWithPasscode.bind(null, albumId), {});

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, router]);

  return (
    <div className="mx-auto max-w-sm rounded-3xl bg-white p-8 text-center shadow-sm ring-1 ring-stone-200/70">
      <p className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-2xl" aria-hidden>
        <Icon name="lock" />
      </p>
      <h1 className="mt-4 text-xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-stone-600">
        Album riêng của <b>{studioName}</b>. Nhập mã PIN được gửi cho bạn để xem ảnh.
      </p>
      <form action={action} className="mt-6 space-y-3">
        <input
          name="passcode"
          type="password"
          inputMode="text"
          autoComplete="off"
          required
          maxLength={32}
          placeholder="Mã PIN"
          aria-label="Mã PIN"
          className="field-input text-center text-lg tracking-[0.4em]"
          aria-invalid={!!state.error}
        />
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state.ok && <p className="text-sm text-emerald-700">Đã mở khóa, đang tải ảnh…</p>}
        <SubmitButton className="w-full">Mở album</SubmitButton>
      </form>
    </div>
  );
}
