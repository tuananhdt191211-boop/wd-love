"use client";
/* eslint-disable @next/next/no-img-element -- ảnh Studio đã được đổi cỡ sẵn khi tải lên, phát qua route có kiểm tra quyền */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import {
  addStudioComment,
  hideStudioComment,
  saveStudioPickNote,
  setStudioGuestName,
  toggleStudioLike,
  toggleStudioPick,
  toggleStudioSave,
} from "@/app/actions/studio";
import { META_LABELS, ROLE_LABEL, studioMediaUrl } from "@/lib/studio-tags";

export type GalleryItem = {
  id: string;
  width: number;
  height: number;
  caption: string | null;
  likeCount: number;
  metadata: Record<string, string | number> | null;
  /** Có lưu bản gốc để tải không */
  hasOriginal?: boolean;
  author?: { username: string; displayName: string; role: keyof typeof ROLE_LABEL; avatarUrl?: string | null };
  album?: { href: string; title: string };
};

/** Trạng thái người xem, đọc trong <Suspense> (xem getViewerState) để giữ tim / lưu / chọn sau khi F5 */
export type GalleryViewer = {
  loggedIn: boolean;
  likedIds: string[];
  savedIds: string[];
  picks: Record<string, string>;
  guestName: string | null;
};

type Props = {
  items: GalleryItem[];
  viewer?: GalleryViewer;
  /** Album cho phép người xem này tải bản gốc */
  allowDownload?: boolean;
  /** Tắt nút tim (album riêng tư) */
  canLike?: boolean;
  /** Hiện tên tác giả trên từng ảnh (feed Khám phá) */
  showAuthor?: boolean;
  /** Album bật cho khách chọn ảnh + ghi chú chỉnh sửa */
  proofingAlbumId?: string;
  emptyText?: string;
};

type Comment = { id: string; body: string; createdAt: string; hidden: boolean; author: { name: string; username: string | null } };

function metaRows(metadata: GalleryItem["metadata"]) {
  if (!metadata || typeof metadata !== "object") return [];
  return META_LABELS.flatMap(([key, label]) => {
    const value = metadata[key];
    return value === undefined || value === null || value === "" ? [] : [{ key, label, value: String(value) }];
  });
}

export function Avatar({ name, url, size = 28 }: { name: string; url?: string | null; size?: number }) {
  if (url) {
    return <img src={url} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f6c1cd] to-[#8f3550] font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

const toggleIn = (set: Set<string>, id: string, on: boolean) => {
  const next = new Set(set);
  if (on) next.add(id);
  else next.delete(id);
  return next;
};

/**
 * Lưới Masonry bằng CSS columns: mỗi ảnh giữ nguyên tỷ lệ gốc (width/height), không crop.
 * Bấm ảnh mở Lightbox: bản preview, EXIF hoặc thông số tranh, tim, lưu, bình luận, chọn ảnh + ghi chú (proofing),
 * tải bản gốc khi được phép.
 */
export function MasonryGallery({ items, viewer, allowDownload = false, canLike = true, showAuthor = false, proofingAlbumId, emptyText }: Props) {
  const [liked, setLiked] = useState(() => new Set(viewer?.likedIds));
  const [saved, setSaved] = useState(() => new Set(viewer?.savedIds));
  const [picks, setPicks] = useState<Record<string, string>>(() => viewer?.picks ?? {});
  const [guestName, setGuestName] = useState(viewer?.guestName ?? "");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [pop, setPop] = useState<{ id: string; n: number } | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [, start] = useTransition();
  const proofing = !!proofingAlbumId;

  const countOf = (item: GalleryItem) => counts[item.id] ?? item.likeCount;

  const like = useCallback(
    (item: GalleryItem) => {
      if (!canLike) return;
      const wasLiked = liked.has(item.id);
      const before = counts[item.id] ?? item.likeCount;
      const apply = (on: boolean, count: number) => {
        setLiked((prev) => toggleIn(prev, item.id, on));
        setCounts((prev) => ({ ...prev, [item.id]: Math.max(0, count) }));
      };
      apply(!wasLiked, before + (wasLiked ? -1 : 1));
      if (!wasLiked) setPop((p) => ({ id: item.id, n: (p?.n ?? 0) + 1 }));
      start(async () => {
        const r = await toggleStudioLike(item.id).catch(() => null);
        if (r) apply(r.liked, r.likeCount);
        else apply(wasLiked, before);
      });
    },
    [canLike, counts, liked]
  );

  const save = (id: string) => {
    const was = saved.has(id);
    setSaved((prev) => toggleIn(prev, id, !was));
    start(async () => {
      const r = await toggleStudioSave(id).catch(() => null);
      if (r && "saved" in r) setSaved((prev) => toggleIn(prev, id, r.saved));
      else setSaved((prev) => toggleIn(prev, id, was));
    });
  };

  const pick = (id: string) => {
    const was = id in picks;
    const setPicked = (on: boolean) =>
      setPicks((prev) => {
        const next = { ...prev };
        if (on) next[id] = prev[id] ?? "";
        else delete next[id];
        return next;
      });
    setPicked(!was);
    start(async () => {
      const r = await toggleStudioPick(id, guestName).catch(() => null);
      if (!r) setPicked(was);
    });
  };

  const saveNote = async (id: string, note: string) => {
    const r = await saveStudioPickNote(id, note, guestName).catch(() => null);
    if (r?.ok) setPicks((prev) => ({ ...prev, [id]: note.trim() }));
    return !!r?.ok;
  };

  if (items.length === 0) {
    return <p className="rounded-3xl bg-white p-10 text-center text-sm text-stone-500 shadow-sm">{emptyText ?? "Chưa có tác phẩm nào."}</p>;
  }

  const pickCount = Object.keys(picks).length;

  return (
    <>
      {proofing && (
        <div className="mb-5 rounded-2xl bg-white p-4 text-sm shadow-sm ring-1 ring-stone-200/70">
          <p className="font-semibold text-stone-800">✓ Chọn ảnh bạn thích</p>
          <p className="mt-0.5 text-stone-600">Bấm dấu ✓ trên ảnh để chọn, mở ảnh để ghi chú chỉnh sửa. Studio nhận được danh sách ngay.</p>
        </div>
      )}

      <div className="columns-2 gap-3 sm:columns-3 lg:columns-4">
        {items.map((item, i) => {
          const isLiked = liked.has(item.id);
          const isPicked = item.id in picks;
          return (
            <figure
              key={item.id}
              className={`group relative mb-3 break-inside-avoid overflow-hidden rounded-2xl bg-stone-200 shadow-sm ${isPicked ? "ring-4 ring-emerald-500" : ""}`}
            >
              <button
                type="button"
                onClick={() => setOpen(i)}
                onDoubleClick={() => !isLiked && like(item)}
                className="block w-full"
                aria-label={item.caption ? `Xem ảnh: ${item.caption}` : "Xem ảnh"}
              >
                <img
                  src={studioMediaUrl(item.id, "thumb")}
                  alt={item.caption ?? ""}
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="block h-auto w-full transition duration-500 group-hover:scale-[1.02]"
                  style={{ aspectRatio: `${item.width} / ${item.height}` }}
                />
              </button>
              {proofing && (
                <button
                  type="button"
                  onClick={() => pick(item.id)}
                  aria-pressed={isPicked}
                  aria-label={isPicked ? "Bỏ chọn ảnh" : "Chọn ảnh"}
                  className={`absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-full text-base font-bold shadow transition active:scale-90 ${
                    isPicked ? "bg-emerald-500 text-white" : "bg-white/85 text-stone-500 backdrop-blur hover:text-emerald-600"
                  }`}
                >
                  ✓
                </button>
              )}
              {proofing && picks[item.id] && (
                <span className="absolute right-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-semibold text-stone-900 shadow" title={picks[item.id]}>
                  ✎ Ghi chú
                </span>
              )}
              {pop?.id === item.id && (
                <span key={pop.n} className="pointer-events-none absolute inset-0 flex items-center justify-center text-6xl text-white" aria-hidden>
                  <span className="animate-[moment-heart_0.8s_ease-out_forwards]">♥</span>
                </span>
              )}
              <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/65 to-transparent px-3 pb-2.5 pt-10 text-white">
                <div className="pointer-events-auto min-w-0">
                  {showAuthor && item.author ? (
                    <Link href={`/studio/${item.author.username}`} className="flex items-center gap-1.5 hover:underline">
                      <Avatar name={item.author.displayName} url={item.author.avatarUrl} size={22} />
                      <span className="truncate text-sm font-semibold">{item.author.displayName}</span>
                    </Link>
                  ) : (
                    item.caption && <p className="truncate text-sm font-semibold">{item.caption}</p>
                  )}
                </div>
                {canLike && (
                  <button
                    type="button"
                    onClick={() => like(item)}
                    aria-pressed={isLiked}
                    aria-label={isLiked ? "Bỏ thích" : "Thả tim"}
                    className="pointer-events-auto flex shrink-0 items-center gap-1 rounded-full bg-black/30 px-2.5 py-1 text-sm backdrop-blur transition active:scale-90"
                  >
                    <span className={isLiked ? "text-rose-400" : ""}>{isLiked ? "♥" : "♡"}</span>
                    <span className="tabular-nums">{countOf(item)}</span>
                  </button>
                )}
              </figcaption>
            </figure>
          );
        })}
      </div>

      {proofing && pickCount > 0 && (
        <div className="sticky bottom-4 z-30 mx-auto mt-6 flex max-w-xl flex-wrap items-center gap-2 rounded-full bg-stone-900/95 py-2 pl-5 pr-2 text-sm text-white shadow-xl backdrop-blur">
          <span className="font-semibold">Đã chọn {pickCount} ảnh</span>
          <form
            className="ml-auto flex items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => void (await setStudioGuestName(proofingAlbumId, guestName)));
            }}
          >
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              maxLength={60}
              placeholder="Tên của bạn"
              aria-label="Tên của bạn"
              className="w-32 rounded-full bg-white/15 px-3 py-1.5 text-white placeholder:text-white/60 focus:outline-none focus:ring-2 focus:ring-white/40 sm:w-40"
            />
            <button className="rounded-full bg-white px-3 py-1.5 font-semibold text-stone-900">Lưu tên</button>
          </form>
        </div>
      )}

      {open !== null && items[open] && (
        <Lightbox
          items={items}
          index={open}
          onIndex={setOpen}
          onClose={() => setOpen(null)}
          liked={liked.has(items[open].id)}
          count={countOf(items[open])}
          onLike={() => like(items[open])}
          canLike={canLike}
          saved={saved.has(items[open].id)}
          onSave={viewer?.loggedIn ? () => save(items[open].id) : undefined}
          allowDownload={allowDownload}
          proofing={proofing ? { picked: items[open].id in picks, note: picks[items[open].id] ?? "", onPick: () => pick(items[open].id), onNote: saveNote } : undefined}
        />
      )}
    </>
  );
}

type LightboxProps = {
  items: GalleryItem[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  liked: boolean;
  count: number;
  onLike: () => void;
  canLike: boolean;
  saved: boolean;
  /** undefined = chưa đăng nhập: nút Lưu dẫn tới trang đăng nhập */
  onSave?: () => void;
  allowDownload: boolean;
  proofing?: { picked: boolean; note: string; onPick: () => void; onNote: (id: string, note: string) => Promise<boolean> };
};

function Lightbox({ items, index, onIndex, onClose, liked, count, onLike, canLike, saved, onSave, allowDownload, proofing }: LightboxProps) {
  const item = items[index];
  const rows = metaRows(item.metadata);
  const prev = index > 0 ? index - 1 : null;
  const next = index < items.length - 1 ? index + 1 : null;
  const path = usePathname();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Đang gõ ghi chú / bình luận thì phím mũi tên không chuyển ảnh
      if (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) {
        if (e.key === "Escape") e.target.blur();
        return;
      }
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && prev !== null) onIndex(prev);
      else if (e.key === "ArrowRight" && next !== null) onIndex(next);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [next, onClose, onIndex, prev]);

  return (
    <div role="dialog" aria-modal aria-label={item.caption ?? "Xem ảnh"} className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white lg:flex-row" onClick={onClose}>
      <div className="relative flex min-h-0 flex-1 items-center justify-center p-3 sm:p-6">
        <img
          key={item.id}
          src={studioMediaUrl(item.id, "preview")}
          alt={item.caption ?? ""}
          width={item.width}
          height={item.height}
          draggable={false}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => e.stopPropagation()}
          className="h-auto max-h-full w-auto max-w-full object-contain"
        />
        {prev !== null && (
          <button
            type="button"
            aria-label="Ảnh trước"
            onClick={(e) => (e.stopPropagation(), onIndex(prev))}
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 px-3 py-2 text-2xl backdrop-blur hover:bg-white/20"
          >
            ‹
          </button>
        )}
        {next !== null && (
          <button
            type="button"
            aria-label="Ảnh sau"
            onClick={(e) => (e.stopPropagation(), onIndex(next))}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 px-3 py-2 text-2xl backdrop-blur hover:bg-white/20"
          >
            ›
          </button>
        )}
      </div>

      <aside
        className="max-h-[45vh] shrink-0 overflow-y-auto border-t border-white/10 bg-black/60 p-5 lg:max-h-none lg:w-96 lg:border-l lg:border-t-0"
        onClick={(e) => e.stopPropagation()}
      >
        {item.author && (
          <Link href={`/studio/${item.author.username}`} className="flex items-center gap-2.5 hover:underline">
            <Avatar name={item.author.displayName} url={item.author.avatarUrl} size={36} />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{item.author.displayName}</span>
              <span className="block text-xs text-white/70">{ROLE_LABEL[item.author.role]}</span>
            </span>
          </Link>
        )}
        {item.caption && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-white/90">{item.caption}</p>}
        {item.album && (
          <Link href={item.album.href} className="mt-2 inline-block text-xs text-white/70 hover:underline">
            Album: {item.album.title} →
          </Link>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {canLike && (
            <button
              type="button"
              onClick={onLike}
              aria-pressed={liked}
              className="flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-semibold transition hover:bg-white/25 active:scale-95"
            >
              <span className={liked ? "text-rose-400" : ""}>{liked ? "♥" : "♡"}</span>
              <span className="tabular-nums">{count}</span>
            </button>
          )}
          {onSave ? (
            <button
              type="button"
              onClick={onSave}
              aria-pressed={saved}
              className="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold transition hover:bg-white/25 active:scale-95"
            >
              {saved ? "🔖 Đã lưu" : "🔖 Lưu"}
            </button>
          ) : (
            <Link href={`/dang-nhap?next=${encodeURIComponent(path)}`} className="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25">
              🔖 Lưu
            </Link>
          )}
          {allowDownload && item.hasOriginal && (
            <a href={studioMediaUrl(item.id, "original")} download className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-stone-900 transition hover:bg-white/90">
              ⬇ Tải bản gốc
            </a>
          )}
        </div>

        {proofing && <ProofingPanel key={item.id} mediaId={item.id} {...proofing} />}

        {rows.length > 0 && (
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl bg-white/5 p-4 text-sm">
            {rows.map((r) => (
              <div key={r.key} className={r.key === "camera" || r.key === "lens" ? "col-span-2" : ""}>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-white/60">{r.label}</dt>
                <dd className="mt-0.5 break-words font-medium">{r.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <Comments key={`c-${item.id}`} mediaId={item.id} loginHref={`/dang-nhap?next=${encodeURIComponent(path)}`} />

        <p className="mt-4 text-xs text-white/50">
          {index + 1} / {items.length}
        </p>
      </aside>

      <button type="button" aria-label="Đóng" onClick={onClose} className="absolute right-4 top-3 text-3xl text-white/90 hover:text-white">
        ×
      </button>
    </div>
  );
}

function ProofingPanel({ mediaId, picked, note, onPick, onNote }: NonNullable<LightboxProps["proofing"]> & { mediaId: string }) {
  const [text, setText] = useState(note);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  return (
    <div className="mt-5 rounded-2xl bg-emerald-500/10 p-4 ring-1 ring-emerald-400/30">
      <button
        type="button"
        onClick={onPick}
        aria-pressed={picked}
        className={`w-full rounded-full px-4 py-2 text-sm font-semibold transition ${picked ? "bg-emerald-500 text-white" : "bg-white/15 hover:bg-white/25"}`}
      >
        {picked ? "✓ Đã chọn ảnh này" : "Chọn ảnh này"}
      </button>
      <form
        className="mt-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setStatus("saving");
          setStatus((await onNote(mediaId, text)) ? "saved" : "error");
        }}
      >
        <label className="text-xs font-semibold text-white/70" htmlFor={`note-${mediaId}`}>
          Ghi chú chỉnh sửa
        </label>
        <textarea
          id={`note-${mediaId}`}
          value={text}
          onChange={(e) => (setText(e.target.value), setStatus("idle"))}
          maxLength={500}
          rows={2}
          placeholder="VD: làm sáng da, xóa người phía sau…"
          className="mt-1 w-full rounded-xl bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-emerald-400/60"
        />
        <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
          <span className={status === "error" ? "text-red-300" : "text-white/60"}>
            {status === "saved" ? "Đã lưu ghi chú ✓" : status === "error" ? "Chưa lưu được, thử lại" : "Lưu ghi chú sẽ tự chọn ảnh"}
          </span>
          <button disabled={status === "saving"} className="rounded-full bg-white px-3 py-1 font-semibold text-stone-900 disabled:opacity-60">
            {status === "saving" ? "Đang lưu…" : "Lưu ghi chú"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Comments({ mediaId, loginHref }: { mediaId: string; loginHref: string }) {
  const [data, setData] = useState<{ comments: Comment[]; loggedIn: boolean; canModerate: boolean } | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    let stop = false;
    fetch(`/api/studio/media/${mediaId}/comments`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((d) => !stop && setData(d))
      .catch(() => !stop && setFailed(true));
    return () => {
      stop = true;
    };
  }, [mediaId]);

  if (failed) return null;

  const submit = () =>
    start(async () => {
      setError(null);
      const r = await addStudioComment(mediaId, text).catch(() => null);
      if (!r) return setError("Chưa gửi được, thử lại");
      if (!r.ok) return setError(r.error);
      setText("");
      setData((d) => (d ? { ...d, comments: [...d.comments, r.comment] } : d));
    });

  const setHidden = (id: string, hidden: boolean) =>
    start(async () => {
      const r = await hideStudioComment(id, hidden).catch(() => null);
      if (r?.ok) setData((d) => (d ? { ...d, comments: d.comments.map((c) => (c.id === id ? { ...c, hidden } : c)) } : d));
    });

  return (
    <section className="mt-6 border-t border-white/10 pt-4" aria-label="Bình luận">
      <h3 className="text-sm font-semibold">Bình luận {data ? `(${data.comments.filter((c) => !c.hidden).length})` : ""}</h3>
      {!data ? (
        <p className="mt-2 text-xs text-white/50">Đang tải…</p>
      ) : (
        <>
          <ul className="mt-3 space-y-3 text-sm">
            {data.comments.map((c) => (
              <li key={c.id} className={c.hidden ? "opacity-50" : ""}>
                <p className="flex items-center justify-between gap-2 text-xs">
                  {c.author.username ? (
                    <Link href={`/studio/${c.author.username}`} className="font-semibold hover:underline">
                      {c.author.name}
                    </Link>
                  ) : (
                    <span className="font-semibold">{c.author.name}</span>
                  )}
                  <span className="flex items-center gap-2 text-white/50">
                    {new Date(c.createdAt).toLocaleDateString("vi-VN")}
                    {data.canModerate && (
                      <button type="button" onClick={() => setHidden(c.id, !c.hidden)} className="text-white/70 underline hover:text-white">
                        {c.hidden ? "Hiện lại" : "Ẩn"}
                      </button>
                    )}
                  </span>
                </p>
                <p className="mt-0.5 whitespace-pre-line break-words text-white/90">{c.body}</p>
              </li>
            ))}
          </ul>
          {data.loggedIn ? (
            <form className="mt-3" onSubmit={(e) => (e.preventDefault(), submit())}>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={500}
                rows={2}
                required
                placeholder="Viết bình luận…"
                aria-label="Viết bình luận"
                className="w-full rounded-xl bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/30"
              />
              <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-red-300">{error}</span>
                <button disabled={pending || !text.trim()} className="rounded-full bg-white px-3 py-1 font-semibold text-stone-900 disabled:opacity-50">
                  Gửi
                </button>
              </div>
            </form>
          ) : (
            <Link href={loginHref} className="mt-3 inline-block text-xs font-semibold text-white/80 underline hover:text-white">
              Đăng nhập để bình luận
            </Link>
          )}
        </>
      )}
    </section>
  );
}
