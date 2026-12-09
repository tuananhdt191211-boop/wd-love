"use client";
/* eslint-disable @next/next/no-img-element -- ảnh cộng đồng đã nén sẵn khi tải lên, phát qua /media */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import {
  addFeedComment,
  deleteFeedPost,
  moderateFeedComment,
  reportFeedPost,
  toggleFeedLike,
  type FeedCommentView,
} from "@/app/actions/community";
import { COMMUNITY_LIMITS, REPORT_REASONS, feedImageUrl, timeAgo } from "@/lib/community";

const loginHref = (postId: string) => `/dang-nhap?next=${encodeURIComponent(`/cong-dong/${postId}`)}`;

type Img = { id: string; key: string; width: number; height: number };

/**
 * Ảnh tác phẩm: lướt ngang (scroll-snap), khung theo tỉ lệ ảnh đầu (giới hạn 4:5 đến 1.91:1),
 * ảnh hiện trọn vẹn (contain) trên nền tối để không cắt mất tác phẩm.
 */
export function Carousel({ images, href, alt }: { images: Img[]; href?: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const first = images[0];
  const ratio = Math.min(1.91, Math.max(0.8, first.width / first.height));
  const go = (d: number) => {
    const el = ref.current;
    if (el) el.scrollTo({ left: (index + d) * el.clientWidth, behavior: "smooth" });
  };
  const slide = (img: Img, i: number) => (
    <img
      src={feedImageUrl(img.key)}
      alt={i === 0 ? alt : ""}
      width={img.width}
      height={img.height}
      loading={i === 0 ? "eager" : "lazy"}
      decoding="async"
      className="h-full w-full object-contain"
    />
  );
  return (
    <div className="cd-carousel group relative" style={{ aspectRatio: String(ratio) }}>
      <div
        ref={ref}
        className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
      >
        {images.map((img, i) => (
          <div key={img.id} className="h-full w-full shrink-0 snap-center">
            {href ? (
              <Link href={href} className="block h-full w-full" tabIndex={i === 0 ? 0 : -1}>
                {slide(img, i)}
              </Link>
            ) : (
              slide(img, i)
            )}
          </div>
        ))}
      </div>
      {images.length > 1 && (
        <>
          <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-semibold text-white">
            {index + 1}/{images.length}
          </span>
          {index > 0 && (
            <button type="button" aria-label="Ảnh trước" onClick={() => go(-1)} className="cd-arrow left-3">
              ‹
            </button>
          )}
          {index < images.length - 1 && (
            <button type="button" aria-label="Ảnh sau" onClick={() => go(1)} className="cd-arrow right-3">
              ›
            </button>
          )}
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
            {images.map((img, i) => (
              <span key={img.id} className={`h-1.5 rounded-full transition-all ${i === index ? "w-4 bg-white" : "w-1.5 bg-white/50"}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Đoạn văn dài thu gọn, bấm "Xem thêm" để mở */
export function ClampText({ text, lines = 4, className = "" }: { text: string; lines?: number; className?: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 280 || text.split("\n").length > lines;
  return (
    <div className={className}>
      <p className="whitespace-pre-line break-words" style={!open && long ? { display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical", overflow: "hidden" } : undefined}>
        {text}
      </p>
      {long && !open && (
        <button type="button" onClick={() => setOpen(true)} className="mt-1 text-sm font-semibold text-[#a79c8b] hover:text-[#f1dcaa]">
          Xem thêm
        </button>
      )}
    </div>
  );
}

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}

/** Thanh hành động dưới bài: thích, bình luận, chia sẻ, menu (báo cáo / xóa) */
export function PostActions({
  postId,
  title,
  initialLiked,
  initialCount,
  commentCount,
  loggedIn,
  canDelete,
  canEdit = false,
  canReport,
  detail = false,
}: {
  postId: string;
  title: string;
  initialLiked: boolean;
  initialCount: number;
  commentCount: number;
  loggedIn: boolean;
  canDelete: boolean;
  canEdit?: boolean;
  canReport: boolean;
  detail?: boolean;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [copied, setCopied] = useState(false);
  const [menu, setMenu] = useState<null | "menu" | "report" | "reported">(null);
  const [pending, start] = useTransition();

  const like = () => {
    if (!loggedIn) return router.push(loginHref(postId));
    setLiked(!liked);
    setCount((c) => c + (liked ? -1 : 1));
    start(async () => {
      const r = await toggleFeedLike(postId);
      if (r && "liked" in r) {
        setLiked(r.liked);
        setCount(r.count);
      } else if (r && "needLogin" in r) router.push(loginHref(postId));
    });
  };

  const share = async () => {
    const url = `${window.location.origin}/cong-dong/${postId}`;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    } catch {}
  };

  const remove = () =>
    start(async () => {
      if (!confirm("Xóa bài đăng này cùng ảnh và bình luận?")) return;
      const r = await deleteFeedPost(postId);
      if (r.ok) {
        if (detail) router.push("/cong-dong");
        else router.refresh();
      }
    });

  const report = (reason: string) =>
    start(async () => {
      const r = await reportFeedPost(postId, reason);
      if (r.needLogin) return router.push(loginHref(postId));
      setMenu("reported");
    });

  return (
    <div className="relative">
      <div className="flex items-center gap-1 text-sm font-semibold text-[#bdb19e]">
        <button type="button" onClick={like} aria-pressed={liked} className={`cd-action ${liked ? "text-[#f1dcaa]" : ""}`} data-on={liked}>
          <Heart filled={liked} />
          {count > 0 && count.toLocaleString("vi-VN")}
          <span className="sr-only">lượt thích</span>
        </button>
        {detail ? (
          <a href="#binh-luan" className="cd-action">
            💬 {commentCount > 0 && commentCount.toLocaleString("vi-VN")}
            <span className="sr-only">bình luận</span>
          </a>
        ) : (
          <Link href={`/cong-dong/${postId}#binh-luan`} className="cd-action">
            💬 {commentCount > 0 && commentCount.toLocaleString("vi-VN")}
            <span className="sr-only">bình luận</span>
          </Link>
        )}
        <button type="button" onClick={share} className="cd-action">
          {copied ? "✓ Đã chép link" : "↗ Chia sẻ"}
        </button>
        {(canDelete || canReport || !loggedIn) && (
          <button type="button" aria-label="Thêm" aria-expanded={!!menu} onClick={() => setMenu(menu ? null : "menu")} className="cd-action ml-auto">
            ⋯
          </button>
        )}
      </div>

      {menu && (
        <div className="absolute bottom-full right-0 z-20 mb-2 w-64 rounded-2xl border border-[#c9a96e]/20 bg-[#1d1914] p-2 text-sm shadow-2xl">
          {menu === "menu" && (
            <>
              {(canReport || !loggedIn) && (
                <button type="button" className="cd-menu-item" onClick={() => (loggedIn ? setMenu("report") : router.push(loginHref(postId)))}>
                  🚩 Báo cáo bài đăng
                </button>
              )}
              {canEdit && (
                <Link href={`/cong-dong/${postId}/sua`} className="cd-menu-item">
                  ✏️ Sửa bài
                </Link>
              )}
              {canDelete && (
                <button type="button" disabled={pending} className="cd-menu-item text-red-400" onClick={remove}>
                  🗑 Xóa bài
                </button>
              )}
            </>
          )}
          {menu === "report" && (
            <>
              <p className="px-3 py-2 text-xs font-semibold text-[#a79c8b]">Lý do báo cáo</p>
              {REPORT_REASONS.map((r) => (
                <button key={r} type="button" disabled={pending} className="cd-menu-item" onClick={() => report(r)}>
                  {r}
                </button>
              ))}
            </>
          )}
          {menu === "reported" && <p className="px-3 py-2 text-[#d5c9b5]">Cảm ơn bạn. Quản trị viên sẽ xem xét bài này.</p>}
        </div>
      )}
    </div>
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
      <textarea value={text} onChange={(e) => setText(e.target.value)} autoFocus={autoFocus} rows={2} maxLength={COMMUNITY_LIMITS.comment} placeholder={placeholder} className="field-input resize-y text-sm" />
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

function Initial({ name }: { name: string }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f1dcaa] to-[#8a6a3a] text-xs font-bold text-[#1a140c]">
      {name.trim()[0]?.toUpperCase() ?? "?"}
    </span>
  );
}

/** Bình luận: trả lời một tầng; tác giả bài / admin ẩn được, người viết tự xóa được */
export function FeedComments({ postId, initial, loggedIn, moderator, heading }: { postId: string; initial: FeedCommentView[]; loggedIn: boolean; moderator: boolean; heading: ReactNode }) {
  const router = useRouter();
  const [comments, setComments] = useState(initial);
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  const roots = useMemo(() => comments.filter((c) => !c.parentId), [comments]);
  const repliesOf = (id: string) => comments.filter((c) => c.parentId === id);
  const visible = comments.filter((c) => !c.hidden).length;

  const send = async (text: string, reply?: string) => {
    setError(null);
    const r = await addFeedComment(postId, text, reply);
    if (!r.ok) {
      if (r.needLogin) router.push(loginHref(postId));
      setError(r.error);
      return false;
    }
    setComments((cs) => [...cs, r.comment]);
    setReplyTo(null);
    return true;
  };

  const act = (c: FeedCommentView, action: "hide" | "show" | "delete") =>
    start(async () => {
      if (action === "delete" && !confirm("Xóa bình luận này?")) return;
      const r = await moderateFeedComment(c.id, action);
      if (!r.ok) return;
      setComments((cs) =>
        action === "delete" ? cs.filter((x) => x.id !== c.id && x.parentId !== c.id) : cs.map((x) => (x.id === c.id ? { ...x, hidden: action === "hide" } : x)),
      );
    });

  const item = (c: FeedCommentView, rootId: string) => (
    <div className={`flex gap-3 ${c.hidden ? "opacity-45" : ""}`}>
      <Initial name={c.author} />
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
            <button type="button" className="font-semibold hover:text-[#f1dcaa]" onClick={() => (loggedIn ? setReplyTo({ id: rootId, name: c.author }) : router.push(loginHref(postId)))}>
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
    <section id="binh-luan" className="scroll-mt-28">
      <h2 className="text-base font-semibold text-[#efe6d6]">
        {heading} <span className="text-[#a79c8b]">({visible})</span>
      </h2>
      <div className="mt-4">
        {loggedIn ? (
          <CommentForm placeholder="Viết bình luận, góp ý cho tác giả…" onSubmit={(t) => send(t)} />
        ) : (
          <div className="rounded-2xl border border-dashed border-[#c9a96e]/30 p-5 text-center text-sm text-[#a79c8b]">
            <Link href={loginHref(postId)} className="font-semibold text-[#f1dcaa] hover:underline">
              Đăng nhập
            </Link>{" "}
            để bình luận và trao đổi với tác giả.
          </div>
        )}
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      </div>
      {roots.length === 0 ? (
        <p className="mt-6 text-center text-sm text-[#a79c8b]">Chưa có bình luận. Hãy là người mở lời đầu tiên!</p>
      ) : (
        <ul className="mt-6 space-y-5">
          {roots.map((root) => (
            <li key={root.id}>
              {item(root, root.id)}
              {repliesOf(root.id).length > 0 && (
                <ul className="ml-11 mt-3 space-y-3 border-l border-[#c9a96e]/15 pl-4">
                  {repliesOf(root.id).map((r) => (
                    <li key={r.id}>{item(r, root.id)}</li>
                  ))}
                </ul>
              )}
              {replyTo?.id === root.id && (
                <div className="ml-11 mt-3">
                  <CommentForm key={replyTo.name} autoFocus initial={`@${replyTo.name} `} placeholder="Viết câu trả lời…" onSubmit={(t) => send(t, root.id)} onCancel={() => setReplyTo(null)} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
