"use client";

import { useActionState } from "react";
import { submitSongRequest } from "@/app/actions/music";
import { FieldErrors } from "@/components/ui";
import type { FormState } from "@/lib/validation";

const noop = async (): Promise<FormState> => ({ message: "Đây là bản xem trước, chưa gửi được yêu cầu." });

/**
 * Khách gửi yêu cầu bài hát (Trạm phát nhạc). Gửi xong form trống lại để gửi tiếp bài khác, tên được giữ.
 * Không có `slug` (trang xem trước): form hiện đủ nhưng không gửi thật.
 */
export function SongRequestForm({ slug, guestName }: { slug?: string; guestName?: string }) {
  const [state, action, pending] = useActionState(slug ? submitSongRequest.bind(null, slug) : noop, {});
  const e = state.errors ?? {};
  const v = state.values ?? {};

  const input =
    "w-full rounded-lg border border-[var(--muted)]/40 bg-transparent px-3 py-2 outline-none focus:border-[var(--accent)]";

  return (
    <form action={action} className="space-y-3" data-no-tap>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm">Tên bạn *</span>
          <input name="name" required maxLength={60} defaultValue={v.name ?? guestName} className={input} />
          <FieldErrors errors={e.name} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm">Bài hát *</span>
          <input
            name="song"
            required
            maxLength={120}
            placeholder="VD: Ngày Đầu Tiên – Đức Phúc"
            defaultValue={state.ok ? "" : v.song}
            className={input}
          />
          <FieldErrors errors={e.song} />
        </label>
      </div>
      <label className="block">
        <span className="mb-1 block text-sm">Lời nhắn / tặng ai</span>
        <input
          name="message"
          maxLength={300}
          placeholder="Tặng cô dâu chú rể, chúc trăm năm hạnh phúc!"
          defaultValue={state.ok ? "" : v.message}
          className={input}
        />
        <FieldErrors errors={e.message} />
      </label>

      {state.message && (
        <p className={`text-sm ${state.ok ? "text-center text-[var(--accent)]" : "text-red-600"}`}>{state.message}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full border border-[var(--accent)] px-6 py-2.5 font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-[var(--surface)] disabled:opacity-60"
      >
        {pending ? "Đang gửi…" : state.ok ? "🎵 Gửi thêm bài khác" : "🎵 Gửi yêu cầu"}
      </button>
    </form>
  );
}
