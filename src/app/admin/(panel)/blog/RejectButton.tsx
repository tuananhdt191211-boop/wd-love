"use client";

import { useTransition } from "react";
import { moderateBlogPost } from "@/app/actions/blog";

/** Từ chối / gỡ bài kèm lý do (tác giả thấy lý do trong trang Bài viết của tôi) */
export function RejectButton({ postId, mode, suggestion = "" }: { postId: string; mode: "reject" | "unpublish"; /** Lý do AI gợi ý, điền sẵn */ suggestion?: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        const reason = prompt(mode === "reject" ? "Lý do từ chối (tác giả sẽ thấy):" : "Lý do gỡ bài (tác giả sẽ thấy):", suggestion);
        if (reason === null) return;
        start(() => moderateBlogPost(postId, mode, reason));
      }}
      className="rounded-full border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
    >
      {pending ? "…" : mode === "reject" ? "Từ chối" : "Gỡ bài"}
    </button>
  );
}
