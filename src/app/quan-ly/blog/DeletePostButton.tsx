"use client";

import { useTransition } from "react";
import { deleteBlogPost } from "@/app/actions/blog";

export function DeletePostButton({ postId }: { postId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!confirm("Xóa hẳn bài viết này cùng bình luận? Không khôi phục được.")) return;
        start(() => deleteBlogPost(postId));
      }}
      className="text-sm font-semibold text-stone-500 transition hover:text-red-600 disabled:opacity-50"
    >
      {pending ? "Đang xóa…" : "Xóa"}
    </button>
  );
}
