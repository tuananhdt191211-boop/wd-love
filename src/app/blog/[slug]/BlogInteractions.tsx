"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { addBlogComment, moderateBlogComment, toggleBlogLike, type BlogCommentView } from "@/app/actions/blog";
import { BLOG_LIMITS } from "@/lib/blog";

const loginHref = (slug: string) => `/dang-nhap?next=${encodeURIComponent(`/blog/${slug}`)}`;

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}

/** Nút thích + chia sẻ */
export function LikeBar({ postId, slug, title, initialLiked, initialCount, loggedIn }: { postId: string; slug: string; title: string; initialLiked: boolean; initialCount: number; loggedIn: boolean }) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const like = () => {
    if (!loggedIn) {
      window.location.href = loginHref(slug);
      return;
    }
    // Đổi ngay trên màn hình, đồng bộ lại theo kết quả server
    setLiked(!liked);
    setCount((c) => c + (liked ? -1 : 1));
    start(async () => {
      const r = await toggleBlogLike(postId);
      if (r && "liked" in r) {
        setLiked(r.liked);
        setCount(r.count);
      } else if (r && "needLogin" in r) window.location.href = loginHref(slug);
    });
  };

  const share = async () => {
    const url = `${window.location.origin}/blog/${slug}`;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {}
  };

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={like}
        disabled={pending}
        data-on={liked}
        aria-pressed={liked}
        className={`bl-like inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
          liked ? "border-[#c9a96e] bg-[#c9a96e]/15 text-[#f1dcaa]" : "border-[#c9a96e]/30 text-[#d5c9b5] hover:border-[#c9a96e]/70"
        }`}
      >
        <Heart filled={liked} />
        {count.toLocaleString("vi-VN")}
        <span className="sr-only">lượt thích</span>
      </button>
      <button type="button" onClick={share} className="inline-flex items-center gap-2 rounded-full border border-[#c9a96e]/30 px-4 py-2 text-sm font-semibold text-[#d5c9b5] transition hover:border-[#c9a96e]/70">
        {copied ? "✓ Đã chép link" : "↗ Chia sẻ"}
      </button>
    </div>
  );
}

function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "vừa xong";
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  if (s < 30 * 86400) return `${Math.floor(s / 86400)} ngày trước`;
  return new Date(iso).toLocaleDateString("vi-VN");
}

function Avatar({ name }: { name: string }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f1dcaa] to-[#8a6a3a] text-sm font-bold text-[#1a140c]">
      {name.trim()[0]?.toUpperCase() ?? "?"}
    </span>
  );
}

function CommentForm({ onSubmit, autoFocus, initial = "", placeholder, onCancel }: { onSubmit: (text: string) => Promise<boolean>; autoFocus?: boolean; initial?: string; placeholder: string; onCancel?: () => void }) {
  const [text, setText] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          if (await onSubmit(text)) setText("");
        });
      }}
      className="flex flex-col gap-2"
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoFocus={autoFocus}
        rows={autoFocus ? 2 : 3}
        maxLength={BLOG_LIMITS.comment}
        placeholder={placeholder}
        className="field-input resize-y text-sm"
      />
      <div className="flex items-center justify-end gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="px-3 py-1.5 text-sm text-[#a79c8b] hover:text-[#efe6d6]">
            Hủy
          </button>
        )}
        <button type="submit" disabled={pending || !text.trim()} className="btn-primary px-5 py-1.5 text-sm">
          {pending ? "Đang gửi…" : "Gửi"}
        </button>
      </div>
    </form>
  );
}

/** Bình luận: trả lời một tầng; tác giả bài / admin ẩn được, người viết tự xóa được */
export function BlogComments({
  postId,
  slug,
  initial,
  loggedIn,
  moderator,
}: {
  postId: string;
  slug: string;
  initial: BlogCommentView[];
  loggedIn: boolean;
  moderator: boolean;
}) {
  const [comments, setComments] = useState(initial);
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  const roots = useMemo(() => comments.filter((c) => !c.parentId), [comments]);
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id);
  const visibleCount = comments.filter((c) => !c.hidden).length;

  const send = async (text: string, reply?: string) => {
    setError(null);
    const r = await addBlogComment(postId, text, reply);
    if (!r.ok) {
      if (r.needLogin) window.location.href = loginHref(slug);
      setError(r.error);
      return false;
    }
    setComments((cs) => [...cs, r.comment]);
    setReplyTo(null);
    return true;
  };

  const act = (c: BlogCommentView, action: "hide" | "show" | "delete") =>
    start(async () => {
      if (action === "delete" && !confirm("Xóa bình luận này?")) return;
      const r = await moderateBlogComment(c.id, action);
      if (!r.ok) return;
      setComments((cs) =>
        action === "delete" ? cs.filter((x) => x.id !== c.id && x.parentId !== c.id) : cs.map((x) => (x.id === c.id ? { ...x, hidden: action === "hide" } : x)),
      );
    });

  const item = (c: BlogCommentView, rootId: string) => (
    <div className={`bl-comment-in flex gap-3 ${c.hidden ? "opacity-45" : ""}`}>
      <Avatar name={c.author} />
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl rounded-tl-sm bg-white/[0.04] px-4 py-2.5 ring-1 ring-[#c9a96e]/10">
          <p className="text-sm font-semibold text-[#efe6d6]">
            {c.author}
            {c.hidden && <span className="ml-2 text-xs font-normal text-[#a79c8b]">(đã ẩn)</span>}
          </p>
          <p className="mt-0.5 whitespace-pre-line break-words text-sm leading-relaxed text-[#d5c9b5]">{c.body}</p>
        </div>
        <div className="mt-1 flex flex-wrap gap-4 px-2 text-xs text-[#a79c8b]">
          <time dateTime={c.createdAt} suppressHydrationWarning>
            {timeAgo(c.createdAt)}
          </time>
          {!c.hidden && (
            <button type="button" className="font-semibold hover:text-[#f1dcaa]" onClick={() => (loggedIn ? setReplyTo({ id: rootId, name: c.author }) : (window.location.href = loginHref(slug)))}>
              Trả lời
            </button>
          )}
          {moderator && (
            <button type="button" className="hover:text-[#f1dcaa]" onClick={() => act(c, c.hidden ? "show" : "hide")}>
              {c.hidden ? "Hiện lại" : "Ẩn"}
            </button>
          )}
          {(c.mine || moderator) && (
            <button type="button" className="hover:text-red-400" onClick={() => act(c, "delete")}>
              Xóa
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <section id="binh-luan" className="scroll-mt-24">
      <h2 className="text-lg font-semibold text-[#efe6d6]">
        Bình luận <span className="text-[#a79c8b]">({visibleCount})</span>
      </h2>

      <div className="mt-5">
        {loggedIn ? (
          <CommentForm placeholder="Chia sẻ suy nghĩ hoặc đặt câu hỏi cho tác giả…" onSubmit={(t) => send(t)} />
        ) : (
          <div className="rounded-2xl border border-dashed border-[#c9a96e]/30 p-5 text-center text-sm text-[#a79c8b]">
            <Link href={loginHref(slug)} className="font-semibold text-[#f1dcaa] hover:underline">
              Đăng nhập
            </Link>{" "}
            để bình luận và trao đổi với tác giả.
          </div>
        )}
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      </div>

      {roots.length === 0 ? (
        <p className="mt-8 text-center text-sm text-[#a79c8b]">Chưa có bình luận. Hãy là người mở lời đầu tiên!</p>
      ) : (
        <ul className="mt-8 space-y-6">
          {roots.map((root) => (
            <li key={root.id}>
              {item(root, root.id)}
              {repliesOf(root.id).length > 0 && (
                <ul className="ml-12 mt-3 space-y-3 border-l border-[#c9a96e]/15 pl-4">
                  {repliesOf(root.id).map((r) => (
                    <li key={r.id}>{item(r, root.id)}</li>
                  ))}
                </ul>
              )}
              {replyTo?.id === root.id && (
                <div className="ml-12 mt-3">
                  <CommentForm
                    key={replyTo.name}
                    autoFocus
                    initial={`@${replyTo.name} `}
                    placeholder="Viết câu trả lời…"
                    onSubmit={(t) => send(t, root.id)}
                    onCancel={() => setReplyTo(null)}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
