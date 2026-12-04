"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { deleteOwnTrack, renameOwnTrack } from "@/app/actions/music";
import { FieldErrors } from "@/components/ui";
import { MAX_MUSIC_MB, MUSIC_ACCEPT, type PickerTrack } from "@/lib/tracks";

type Props = {
  /** Có khi đang sửa thiệp: cho tải nhạc riêng */
  weddingId?: string;
  library: PickerTrack[];
  ownTracks: PickerTrack[];
  /** Danh sách phát ban đầu "id1,id2" */
  defaultValue: string;
  maxTracks: number;
  upgradeHint?: string;
  errors?: string[];
  /** Báo form cha làm mới khung xem trước */
  onChange: () => void;
};

/**
 * Chọn nhạc cho Trạm phát nhạc: danh sách phát (sắp xếp, bỏ bài), kho nhạc có sẵn (lọc theo nhóm, tìm, nghe thử)
 * và nhạc riêng tự tải lên. Gửi lên form qua input ẩn name="tracks".
 */
export function MusicPicker({ weddingId, library, ownTracks, defaultValue, maxTracks, upgradeHint, errors, onChange }: Props) {
  const [ids, setIds] = useState(() => defaultValue.split(",").filter(Boolean));
  const [own, setOwn] = useState(ownTracks);
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [listening, setListening] = useState<string | null>(null);
  const [status, setStatus] = useState<{ text: string; error?: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  const sample = useRef<HTMLAudioElement | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const byId = useMemo(() => new Map([...library, ...own].map((t) => [t.id, t])), [library, own]);
  const playlist = ids.map((id) => byId.get(id)).filter((t) => t !== undefined);
  const full = playlist.length >= maxTracks;
  const categories = useMemo(
    () => [...new Set(library.map((t) => t.category).filter((c): c is string => !!c))],
    [library],
  );
  const q = query.trim().toLowerCase();
  const shown = library.filter(
    (t) =>
      (!category || t.category === category) &&
      (!q || t.title.toLowerCase().includes(q) || t.artist?.toLowerCase().includes(q)),
  );

  // Báo form cha sau khi danh sách phát đổi (input ẩn đã có giá trị mới)
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    onChange();
  }, [ids, onChange]);

  useEffect(() => () => sample.current?.pause(), []);

  const listen = (t: PickerTrack) => {
    sample.current ??= new Audio();
    const a = sample.current;
    if (listening === t.id) {
      a.pause();
      setListening(null);
      return;
    }
    a.src = t.src;
    a.onended = () => setListening(null);
    a.play().catch(() => setListening(null));
    setListening(t.id);
  };

  const add = (id: string) => !full && !ids.includes(id) && setIds([...ids, id]);
  const remove = (id: string) => setIds(ids.filter((x) => x !== id));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    const next = [...ids];
    [next[i], next[j]] = [next[j], next[i]];
    setIds(next);
  };

  async function onUpload(files: FileList | null) {
    if (!weddingId || !files?.length) return;
    const added: string[] = [];
    for (const [i, file] of [...files].entries()) {
      setStatus({ text: `Đang tải ${file.name} (${i + 1}/${files.length})…` });
      const body = new FormData();
      body.append("file", file);
      const res = await fetch(`/api/weddings/${weddingId}/music`, { method: "POST", body });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setStatus({ text: data?.error ?? "Tải lên thất bại", error: true });
        break;
      }
      const track = data.track as PickerTrack;
      setOwn((o) => [...o, track]);
      if (data.added) added.push(track.id);
      setStatus({ text: data.added ? "Đã tải lên và thêm vào danh sách phát." : "Đã tải lên (danh sách phát đã đầy)." });
    }
    if (added.length) setIds((cur) => [...cur, ...added.filter((id) => !cur.includes(id))]);
    if (fileInput.current) fileInput.current.value = "";
  }

  const rename = (t: PickerTrack) => {
    const title = prompt("Tên bài hát", t.title)?.trim();
    if (!title || !weddingId) return;
    const artist = prompt("Ca sĩ (có thể bỏ trống)", t.artist ?? "")?.trim() ?? "";
    startTransition(async () => {
      const r = await renameOwnTrack(weddingId, t.id, title, artist);
      if ("error" in r) return setStatus({ text: r.error ?? "Không đổi được tên", error: true });
      setOwn((o) => o.map((x) => (x.id === t.id ? { ...x, title, artist: artist || null } : x)));
      onChange();
    });
  };

  const removeOwn = (t: PickerTrack) => {
    if (!weddingId || !confirm(`Xóa hẳn bài "${t.title}"?`)) return;
    startTransition(async () => {
      await deleteOwnTrack(weddingId, t.id);
      setOwn((o) => o.filter((x) => x.id !== t.id));
      setIds((cur) => cur.filter((id) => id !== t.id));
    });
  };

  const playBtn = (t: PickerTrack) => (
    <button
      type="button"
      onClick={() => listen(t)}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs ${listening === t.id ? "bg-brand text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"}`}
      aria-label={listening === t.id ? "Dừng nghe thử" : `Nghe thử ${t.title}`}
    >
      {listening === t.id ? "■" : "▶"}
    </button>
  );
  const name = (t: PickerTrack) => (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-medium">{t.title}</span>
      <span className="block truncate text-xs text-stone-500">
        {[t.artist, t.own ? "Nhạc của bạn" : t.category].filter(Boolean).join(" · ") || " "}
      </span>
    </span>
  );

  return (
    <div className="space-y-6">
      <input type="hidden" name="tracks" value={ids.join(",")} />

      {/* Danh sách phát */}
      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <p className="field-label mb-0">Danh sách phát trên thiệp</p>
          <span className={`text-xs ${full ? "font-semibold text-amber-700" : "text-stone-500"}`}>
            {playlist.length}/{maxTracks} bài
          </span>
        </div>
        {playlist.length === 0 ? (
          <p className="rounded-xl border-2 border-dashed border-stone-200 px-4 py-6 text-center text-sm text-stone-500">
            Chưa có bài nào. Chọn từ kho nhạc bên dưới{weddingId ? " hoặc tải nhạc của bạn lên" : ""}.
          </p>
        ) : (
          <ol className="divide-y divide-stone-100 rounded-xl border border-stone-200">
            {playlist.map((t, i) => (
              <li key={t.id} className="flex items-center gap-2 px-3 py-2">
                <span className="w-4 text-center text-xs text-stone-400">{i + 1}</span>
                {playBtn(t)}
                {name(t)}
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-1 text-stone-500 disabled:opacity-30" aria-label="Lên trên">
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === playlist.length - 1}
                  className="px-1 text-stone-500 disabled:opacity-30"
                  aria-label="Xuống dưới"
                >
                  ↓
                </button>
                <button type="button" onClick={() => remove(t.id)} className="px-1 text-red-500" aria-label={`Bỏ ${t.title} khỏi danh sách`}>
                  ✕
                </button>
              </li>
            ))}
          </ol>
        )}
        <FieldErrors errors={errors} />
        {full && upgradeHint && <p className="mt-2 text-xs text-amber-700">{upgradeHint}</p>}
        {playlist.length > 0 && (
          <p className="mt-2 text-xs text-stone-500">Bài đầu tiên tự phát khi khách mở thiệp; hết bài tự chuyển bài tiếp.</p>
        )}
      </div>

      {/* Kho nhạc */}
      <div>
        <p className="field-label">Kho nhạc có sẵn</p>
        {library.length === 0 ? (
          <p className="text-sm text-stone-500">Kho nhạc đang được cập nhật.</p>
        ) : (
          <>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {[null, ...categories].map((c) => (
                <button
                  key={c ?? "all"}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`rounded-full px-3 py-1 text-xs ${category === c ? "bg-stone-900 text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"}`}
                >
                  {c ?? "Tất cả"}
                </button>
              ))}
            </div>
            {library.length > 8 && (
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm tên bài, ca sĩ…"
                className="field-input mb-2"
                aria-label="Tìm trong kho nhạc"
              />
            )}
            <ul className="max-h-72 divide-y divide-stone-100 overflow-y-auto rounded-xl border border-stone-200">
              {shown.map((t) => {
                const inList = ids.includes(t.id);
                return (
                  <li key={t.id} className="flex items-center gap-2 px-3 py-2">
                    {playBtn(t)}
                    {name(t)}
                    <button
                      type="button"
                      onClick={() => (inList ? remove(t.id) : add(t.id))}
                      disabled={!inList && full}
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${inList ? "bg-emerald-50 text-emerald-700" : "bg-brand/10 text-brand hover:bg-brand/20"} disabled:opacity-40`}
                    >
                      {inList ? "✓ Đã chọn" : "+ Thêm"}
                    </button>
                  </li>
                );
              })}
              {shown.length === 0 && <li className="px-3 py-4 text-center text-sm text-stone-500">Không có bài phù hợp.</li>}
            </ul>
          </>
        )}
      </div>

      {/* Nhạc riêng */}
      <div>
        <p className="field-label">Nhạc của bạn</p>
        {!weddingId ? (
          <p className="text-sm text-stone-500">Sau khi tạo thiệp, bạn có thể tải bài hát của riêng mình lên (MP3/M4A).</p>
        ) : (
          <>
            <p className="mb-2 text-xs text-stone-500">
              MP3/M4A, tối đa {MAX_MUSIC_MB}MB mỗi bài. Chỉ dùng bài hát bạn có quyền sử dụng.
            </p>
            {own.length > 0 && (
              <ul className="mb-3 divide-y divide-stone-100 rounded-xl border border-stone-200">
                {own.map((t) => {
                  const inList = ids.includes(t.id);
                  return (
                    <li key={t.id} className="flex items-center gap-2 px-3 py-2">
                      {playBtn(t)}
                      {name(t)}
                      <button type="button" onClick={() => rename(t)} disabled={pending} className="text-xs text-stone-500 hover:text-stone-900">
                        Đổi tên
                      </button>
                      <button
                        type="button"
                        onClick={() => (inList ? remove(t.id) : add(t.id))}
                        disabled={!inList && full}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${inList ? "bg-emerald-50 text-emerald-700" : "bg-brand/10 text-brand"} disabled:opacity-40`}
                      >
                        {inList ? "✓ Đã chọn" : "+ Thêm"}
                      </button>
                      <button type="button" onClick={() => removeOwn(t)} disabled={pending} className="px-1 text-red-500" aria-label={`Xóa ${t.title}`}>
                        🗑
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <label className={`btn-secondary cursor-pointer ${status && !status.error && status.text.startsWith("Đang") ? "pointer-events-none opacity-50" : ""}`}>
              🎵 Tải nhạc lên
              <input ref={fileInput} type="file" accept={MUSIC_ACCEPT} multiple className="sr-only" onChange={(e) => onUpload(e.target.files)} />
            </label>
          </>
        )}
        {status && <p className={`mt-2 text-sm ${status.error ? "text-red-600" : "text-brand"}`}>{status.text}</p>}
      </div>
    </div>
  );
}
