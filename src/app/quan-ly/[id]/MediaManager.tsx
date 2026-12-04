"use client";
/* eslint-disable @next/next/no-img-element -- ảnh đã được nén/đổi cỡ sẵn khi tải lên */

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { deletePhoto, removeMusic, setCoverPhoto, setPortrait } from "@/app/actions/media";
import { setPhotoShared } from "@/app/actions/moments";
import type { ShareStatus } from "@/generated/prisma/enums";
import { mediaUrl, photoUrl } from "@/lib/media";

const SHARE_BADGE: Record<ShareStatus, string | null> = {
  PRIVATE: null,
  PENDING: "⏳ Chờ duyệt",
  APPROVED: "🌐 Công khai",
  REJECTED: "Không được duyệt",
};

type Props = {
  weddingId: string;
  photos: { id: string; storageKey: string; shareStatus: ShareStatus }[];
  maxPhotos: number;
  musicKey: string | null;
  groomPhotoId: string | null;
  bridePhotoId: string | null;
  upgradeHint?: string;
};

const SHARE_CONFIRM =
  "Chia sẻ ảnh này lên trang Khoảnh khắc cưới?\n\n" +
  "• Ảnh hiện công khai (kèm tên hai bạn) sau khi được duyệt.\n" +
  "• Chỉ chia sẻ ảnh bạn có quyền đăng và mọi người trong ảnh đều đồng ý.\n" +
  "• Bạn có thể gỡ bất cứ lúc nào.";

async function upload(url: string, file: File) {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch(url, { method: "POST", body });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error ?? "Tải lên thất bại");
  }
}

export function MediaManager({
  weddingId,
  photos,
  maxPhotos,
  musicKey,
  groomPhotoId,
  bridePhotoId,
  upgradeHint,
}: Props) {
  const router = useRouter();
  const photoInput = useRef<HTMLInputElement>(null);
  const musicInput = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const remaining = maxPhotos - photos.length;

  async function onPhotos(files: FileList | null) {
    if (!files?.length) return;
    const list = [...files].slice(0, Math.max(0, remaining));
    const errs: string[] = [];
    if (files.length > list.length) errs.push(`Chỉ còn chỗ cho ${remaining} ảnh, đã bỏ qua ${files.length - list.length} ảnh.`);
    // Gửi lần lượt từng ảnh: có tiến độ, và mỗi request nhỏ
    for (let i = 0; i < list.length; i++) {
      setProgress(`Đang tải ảnh ${i + 1}/${list.length}…`);
      try {
        await upload(`/api/weddings/${weddingId}/photos`, list[i]);
      } catch (e) {
        errs.push(`${list[i].name}: ${(e as Error).message}`);
        if ((e as Error).message.includes("tối đa")) break;
      }
    }
    setProgress(null);
    setErrors(errs);
    if (photoInput.current) photoInput.current.value = "";
    router.refresh();
  }

  async function onMusic(file: File | undefined) {
    if (!file) return;
    setProgress("Đang tải nhạc…");
    try {
      await upload(`/api/weddings/${weddingId}/music`, file);
      setErrors([]);
    } catch (e) {
      setErrors([(e as Error).message]);
    }
    setProgress(null);
    if (musicInput.current) musicInput.current.value = "";
    router.refresh();
  }

  const busy = progress !== null || pending;

  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-stone-600">
            {photos.length}/{maxPhotos} ảnh · Ảnh đầu tiên là <b>ảnh bìa</b> · Chọn ảnh chân dung cô dâu, chú rể
          </p>
          <label className={`btn-primary cursor-pointer ${busy || remaining <= 0 ? "pointer-events-none opacity-50" : ""}`}>
            + Thêm ảnh
            <input
              ref={photoInput}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => onPhotos(e.target.files)}
            />
          </label>
        </div>
        {remaining <= 0 && upgradeHint && <p className="mt-2 text-sm text-amber-700">{upgradeHint}</p>}

        {photos.length > 0 ? (
          <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {photos.map((p, i) => (
              <li key={p.id} className="group relative aspect-square overflow-hidden rounded-lg bg-stone-100">
                <img src={photoUrl(p.storageKey, "sm")} alt="" loading="lazy" className="h-full w-full object-cover" />
                <div className="absolute left-1 top-1 flex flex-wrap gap-1">
                  {i === 0 && <Badge>Ảnh bìa</Badge>}
                  {p.id === groomPhotoId && <Badge>Chú rể</Badge>}
                  {p.id === bridePhotoId && <Badge>Cô dâu</Badge>}
                  {SHARE_BADGE[p.shareStatus] && <Badge>{SHARE_BADGE[p.shareStatus]}</Badge>}
                </div>
                <div className="absolute right-1 top-1 flex flex-col gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                  {(["groom", "bride"] as const).map((role) => (
                    <button
                      key={role}
                      type="button"
                      disabled={busy}
                      onClick={() => startTransition(() => setPortrait(weddingId, p.id, role))}
                      className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-stone-700 hover:bg-white"
                      title={role === "groom" ? "Dùng làm ảnh chân dung chú rể" : "Dùng làm ảnh chân dung cô dâu"}
                    >
                      {role === "groom" ? "♂ Chú rể" : "♀ Cô dâu"}
                    </button>
                  ))}
                  {p.shareStatus !== "REJECTED" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        const share = p.shareStatus === "PRIVATE";
                        if (share && !confirm(SHARE_CONFIRM)) return;
                        startTransition(() => setPhotoShared(weddingId, p.id, share));
                      }}
                      className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-stone-700 hover:bg-white"
                      title="Trang Khoảnh khắc cưới: nơi mọi người xem ảnh cưới đẹp được chia sẻ công khai"
                    >
                      {p.shareStatus === "PRIVATE" ? "🌐 Chia sẻ" : "Gỡ chia sẻ"}
                    </button>
                  )}
                </div>
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/60 px-1.5 py-1 text-[11px] text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100">
                  {i !== 0 ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => startTransition(() => setCoverPhoto(weddingId, p.id))}
                    >
                      Đặt làm bìa
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    className="text-red-300"
                    onClick={() => {
                      if (confirm("Xóa ảnh này?")) startTransition(() => deletePhoto(weddingId, p.id));
                    }}
                  >
                    Xóa
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <button
            type="button"
            onClick={() => photoInput.current?.click()}
            className="mt-4 flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 py-10 text-stone-500 hover:border-brand hover:text-brand"
          >
            <span className="text-3xl">📷</span>
            <span className="mt-2 text-sm">Thêm ảnh cưới để thiệp sinh động hơn</span>
          </button>
        )}
      </div>

      <div className="border-t border-stone-100 pt-6">
        <p className="field-label">Nhạc nền</p>
        <p className="mb-3 text-sm text-stone-500">
          Phát khi khách mở thiệp. File MP3/M4A, tối đa 10MB. Chỉ dùng bài hát bạn có quyền sử dụng.
        </p>
        {musicKey && <audio src={mediaUrl(musicKey)} controls preload="none" className="mb-3 w-full" />}
        <div className="flex flex-wrap gap-3">
          <label className={`btn-secondary cursor-pointer ${busy ? "pointer-events-none opacity-50" : ""}`}>
            {musicKey ? "Đổi nhạc" : "🎵 Tải nhạc lên"}
            <input
              ref={musicInput}
              type="file"
              accept="audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a"
              className="sr-only"
              onChange={(e) => onMusic(e.target.files?.[0])}
            />
          </label>
          {musicKey && (
            <button
              type="button"
              disabled={busy}
              className="text-sm text-red-600"
              onClick={() => startTransition(() => removeMusic(weddingId))}
            >
              Gỡ nhạc
            </button>
          )}
        </div>
      </div>

      {(progress || pending) && <p className="text-sm text-brand">{progress ?? "Đang cập nhật…"}</p>}
      {errors.length > 0 && (
        <ul className="space-y-1 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="rounded bg-brand px-1.5 py-0.5 text-[10px] font-semibold text-white">{children}</span>;
}
