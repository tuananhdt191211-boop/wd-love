"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { DriveImport, type DriveSource } from "./DriveImport";
import type { PickerConfig } from "./drive-picker";
import { Icon } from "@/components/MenuIcon";

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const MAX_MB = 25;

type Job = { name: string; status: "wait" | "up" | "done" | "skip" | "error"; error?: string };

const STATUS_TEXT: Record<Job["status"], string> = { wait: "Đang chờ", up: "Đang tải…", done: "Xong", skip: "Đã có trong album", error: "Lỗi" };

export type DriveOptions = { link: boolean; picker: PickerConfig | null };

/**
 * Tải nhiều ảnh lên một album, lần lượt từng file (route handler, không qua server action vì giới hạn 1MB).
 * Họa sĩ (ARTIST) điền thêm thông số tranh; nhiếp ảnh gia để server tự đọc EXIF.
 */
export function StudioUploader({
  albumId,
  role,
  drive,
}: {
  albumId: string;
  role: "PHOTOGRAPHER" | "ARTIST" | "CLIENT";
  /** Nhập từ Google Drive (admin bật ở /admin/cai-dat#google-drive) */
  drive?: DriveOptions;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [busy, setBusy] = useState(false);
  const isArtist = role === "ARTIST";

  const setJob = (i: number, patch: Partial<Job>) => setJobs((prev) => prev.map((j, k) => (k === i ? { ...j, ...patch } : j)));

  async function start() {
    const files = [...(input.current?.files ?? [])];
    if (!files.length || !form.current) return;
    const fields = new FormData(form.current);
    setBusy(true);
    setJobs(files.map((f) => ({ name: f.name, status: "wait" })));

    let uploaded = 0;
    for (const [i, file] of files.entries()) {
      if (file.size > MAX_MB * 1024 * 1024) {
        setJob(i, { status: "error", error: `Vượt quá ${MAX_MB}MB` });
        continue;
      }
      setJob(i, { status: "up" });
      const body = new FormData();
      body.append("file", file);
      body.append("keepOriginal", fields.get("keepOriginal") === "on" ? "true" : "false");
      body.append("showOnFeed", fields.get("showOnFeed") === "on" ? "true" : "false");
      for (const key of ["caption", "medium", "dimensions", "year", "status"]) {
        const v = String(fields.get(key) ?? "").trim();
        if (v) body.append(key, v);
      }
      try {
        const res = await fetch(`/api/studio/albums/${albumId}/media`, { method: "POST", body });
        if (res.status === 413) throw new Error("Ảnh quá lớn: máy chủ hiện chỉ nhận tối đa ~4,5MB mỗi ảnh");
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.error ?? "Tải lên thất bại");
        }
        uploaded++;
        setJob(i, { status: "done" });
      } catch (e) {
        setJob(i, { status: "error", error: e instanceof Error ? e.message : "Tải lên thất bại" });
      }
    }

    setBusy(false);
    if (input.current) input.current.value = "";
    if (uploaded > 0) router.refresh();
  }

  /** Nhập lần lượt từng ảnh Drive (máy chủ tải thẳng từ Google, không qua máy của thợ) */
  async function importDrive(files: DriveSource[], token?: string): Promise<"ok" | "expired"> {
    if (!form.current || !files.length) return "ok";
    const fields = new FormData(form.current);
    const str = (k: string) => String(fields.get(k) ?? "").trim();
    setBusy(true);
    setJobs(files.map((f) => ({ name: f.name, status: "wait" })));
    let imported = 0;
    let expired = false;
    for (const [i, f] of files.entries()) {
      if (expired) {
        setJob(i, { status: "error", error: "Phiên Google hết hạn, chọn lại" });
        continue;
      }
      setJob(i, { status: "up" });
      try {
        const res = await fetch(`/api/studio/albums/${albumId}/drive`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileId: f.id,
            size: f.size,
            token,
            keepOriginal: fields.get("keepOriginal") === "on",
            showOnFeed: fields.get("showOnFeed") === "on",
            caption: str("caption"),
            artwork: { medium: str("medium"), dimensions: str("dimensions"), year: str("year"), status: str("status") },
          }),
        });
        const data = await res.json().catch(() => null);
        if (res.status === 401 && token) expired = true;
        if (!res.ok) throw new Error(data?.error ?? "Nhập thất bại");
        if (data?.skipped) setJob(i, { status: "skip" });
        else {
          imported++;
          setJob(i, { status: "done" });
        }
      } catch (e) {
        setJob(i, { status: "error", error: e instanceof Error ? e.message : "Nhập thất bại" });
      }
    }
    setBusy(false);
    if (imported > 0) router.refresh();
    return expired ? "expired" : "ok";
  }

  const done = jobs.filter((j) => j.status === "done" || j.status === "skip").length;

  return (
    <form ref={form} onSubmit={(e) => (e.preventDefault(), start())} className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Tải ảnh lên</h2>
        <span className="text-xs text-stone-500">JPG, PNG, WebP, AVIF · tối đa {MAX_MB}MB mỗi ảnh</span>
      </div>

      <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50/60 p-6 text-center transition hover:border-rose-400 hover:bg-rose-50/40">
        <span className="block text-3xl" aria-hidden>
          <Icon name="image" />
        </span>
        <span className="mt-2 block text-sm font-semibold text-stone-700">Chọn nhiều ảnh cùng lúc</span>
        <input ref={input} type="file" accept={ACCEPT} multiple className="sr-only" disabled={busy} onChange={() => setJobs([])} />
      </label>

      {drive && (drive.link || drive.picker) && <DriveImport albumId={albumId} busy={busy} link={drive.link} picker={drive.picker} onImport={importDrive} />}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="keepOriginal" className="mt-0.5 accent-rose-500" />
          <span>
            <b>Lưu kèm bản gốc</b>
            <span className="block text-xs text-stone-500">Để khách tải file gốc chất lượng cao (tốn thêm dung lượng).</span>
          </span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="showOnFeed" defaultChecked className="mt-0.5 accent-rose-500" />
          <span>
            <b>Hiện trên Khám phá</b>
            <span className="block text-xs text-stone-500">Chỉ áp dụng khi album đang công khai.</span>
          </span>
        </label>
      </div>

      <label className="block">
        <span className="field-label">Chú thích (áp dụng cho các ảnh lần này)</span>
        <input name="caption" maxLength={500} className="field-input" placeholder="VD: Bộ ảnh cưới Đà Lạt, nắng sớm" />
      </label>

      {isArtist && (
        <fieldset className="grid gap-3 rounded-2xl bg-stone-50 p-4 sm:grid-cols-2">
          <legend className="px-1 text-sm font-semibold text-stone-700">Thông số tranh</legend>
          <label className="block">
            <span className="field-label">Chất liệu</span>
            <input name="medium" maxLength={80} className="field-input" placeholder="Sơn dầu trên canvas" />
          </label>
          <label className="block">
            <span className="field-label">Kích thước</span>
            <input name="dimensions" maxLength={40} className="field-input" placeholder="60 × 80 cm" />
          </label>
          <label className="block">
            <span className="field-label">Năm sáng tác</span>
            <input name="year" maxLength={4} inputMode="numeric" pattern="\d{4}" className="field-input" placeholder="2026" />
          </label>
          <label className="block">
            <span className="field-label">Tình trạng</span>
            <select name="status" className="field-input" defaultValue="">
              <option value="">Không ghi</option>
              <option value="Còn tranh">Còn tranh</option>
              <option value="Đã bán">Đã bán</option>
              <option value="Nhận đặt vẽ">Nhận đặt vẽ</option>
              <option value="Không bán">Không bán</option>
            </select>
          </label>
        </fieldset>
      )}

      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? `Đang tải ${done}/${jobs.length}…` : "Tải ảnh từ máy lên"}
      </button>

      {jobs.length > 0 && (
        <ul className="max-h-60 space-y-1 overflow-y-auto text-sm" aria-live="polite">
          {jobs.map((j, i) => (
            <li key={`${j.name}-${i}`} className="flex items-center justify-between gap-3 rounded-lg bg-stone-50 px-3 py-1.5">
              <span className="truncate">{j.name}</span>
              <span
                className={`shrink-0 text-xs font-semibold ${
                  j.status === "done" ? "text-emerald-700" : j.status === "skip" ? "text-stone-400" : j.status === "error" ? "text-red-600" : "text-stone-500"
                }`}
              >
                {j.status === "error" ? j.error : STATUS_TEXT[j.status]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
