"use client";

import { useState, useTransition } from "react";
import { addAlbumVideo, deleteAlbumVideo, moveAlbumVideo } from "@/app/actions/studio";
import { MAX_ALBUM_VIDEOS, PROVIDER_LABEL, parseVideoUrl, type VideoProvider } from "@/lib/studio-video";
import { Icon } from "@/components/MenuIcon";

type Row = { id: string; provider: string; title: string | null; url: string };

/** Thợ dán link video (YouTube / Vimeo / Google Drive / mp4) vào album, sắp thứ tự, xóa */
export function VideoManager({ albumId, videos }: { albumId: string; videos: Row[] }) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startAdd] = useTransition();
  const [busy, start] = useTransition();
  const parsed = url.trim() ? parseVideoUrl(url) : null;
  const full = videos.length >= MAX_ALBUM_VIDEOS;

  return (
    <section className="card mt-10 space-y-4">
      <div>
        <h2 className="text-lg font-bold"><Icon name="video" /> Video trong album</h2>
        <p className="mt-1 text-sm text-stone-600">
          Dán link phim cưới, highlight, behind the scenes: YouTube (kể cả video không công khai), Vimeo, Google Drive (bật “Bất kỳ ai có đường liên kết”) hoặc
          file .mp4. Khách xem ngay trên album, theo đúng quyền xem của album.
        </p>
      </div>
      {videos.length > 0 && (
        <ul className="divide-y divide-stone-100 rounded-2xl ring-1 ring-stone-200">
          {videos.map((v, i) => (
            <li key={v.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600">{PROVIDER_LABEL[v.provider as VideoProvider] ?? v.provider}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-stone-800">{v.title ?? "Video không tên"}</span>
                <a href={v.url} target="_blank" rel="noopener noreferrer" className="block truncate text-xs text-stone-500 hover:underline">
                  {v.url}
                </a>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-xs font-semibold">
                <button type="button" disabled={busy || i === 0} onClick={() => start(() => moveAlbumVideo(v.id, -1))} className="rounded-full px-2 py-1 text-stone-600 hover:bg-stone-100 disabled:opacity-30" aria-label="Lên trên">
                  ↑
                </button>
                <button
                  type="button"
                  disabled={busy || i === videos.length - 1}
                  onClick={() => start(() => moveAlbumVideo(v.id, 1))}
                  className="rounded-full px-2 py-1 text-stone-600 hover:bg-stone-100 disabled:opacity-30"
                  aria-label="Xuống dưới"
                >
                  ↓
                </button>
                <button type="button" disabled={busy} onClick={() => confirm("Xóa video này khỏi album?") && start(() => deleteAlbumVideo(v.id))} className="rounded-full px-2 py-1 text-stone-500 hover:text-red-600">
                  Xóa
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            startAdd(async () => {
              const r = await addAlbumVideo(albumId, {}, fd).catch(() => ({ error: "Chưa thêm được, kiểm tra mạng rồi thử lại." }));
              if (r.error) return setError(r.error);
              setError(null);
              setUrl("");
              setTitle("");
            });
          }}
          className="space-y-3"
        >
          <label className="block">
            <span className="field-label">Link video</span>
            <input name="url" value={url} onChange={(e) => setUrl(e.target.value)} required inputMode="url" placeholder="https://youtu.be/…" className="field-input" />
            {url.trim() && (
              <span className={`mt-1 block text-xs ${parsed ? "text-emerald-700" : "text-amber-700"}`}>
                {parsed ? `✓ ${PROVIDER_LABEL[parsed.provider]}${parsed.startSec ? ` · bắt đầu ở giây ${parsed.startSec}` : ""}` : "Chưa nhận ra link này"}
              </span>
            )}
          </label>
          <label className="block">
            <span className="field-label">Tên video (không bắt buộc)</span>
            <input name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="VD: Phim cưới highlight" className="field-input" />
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button disabled={pending || !parsed} className="btn-primary !px-5 !py-2.5 text-sm">
            {pending ? "Đang thêm…" : "＋ Thêm video"}
          </button>
        </form>
      )}
    </section>
  );
}
