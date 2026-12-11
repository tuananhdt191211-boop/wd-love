"use client";
/* eslint-disable @next/next/no-img-element -- ảnh Studio phát qua route có kiểm tra quyền */

import { useMemo, useState, useTransition } from "react";
import { saveQcFlags, setMediaHidden } from "@/app/actions/studio";
import { QC_LABEL, QC_LABEL_EN, eyesClosed, judge, loadBitmap, loadEyeModel, measure, type Metrics, type QcFlag } from "@/lib/photo-qc";
import { studioMediaUrl } from "@/lib/studio-tags";
import { Icon } from "@/components/MenuIcon";
import { useSiteLang, useTr } from "@/components/useSiteLang";

export type QcItem = { id: string; fileName: string | null; hidden: boolean; qcFlags: string[] };

type Phase = { kind: "idle" } | { kind: "running"; done: number; total: number; step: string } | { kind: "done"; eyes: "ok" | "skipped" | "failed" };

const FLAG_ORDER: QcFlag[] = ["blur", "eyes", "dup", "dark", "bright"];

/**
 * "Lọc ảnh lỗi trước khi gửi khách": đo trên trình duyệt (ảnh không gửi đi đâu), gắn cờ, chủ album quyết định
 * ẩn hay giữ. Không bao giờ tự xóa hay tự ẩn ảnh.
 */
export function QualityCheck({ albumId, items }: { albumId: string; items: QcItem[] }) {
  const tr = useTr();
  const lang = useSiteLang();
  const QL = lang === "en" ? QC_LABEL_EN : QC_LABEL;
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [checkEyes, setCheckEyes] = useState(true);
  const [flags, setFlags] = useState<Record<string, string[]>>(() => Object.fromEntries(items.filter((i) => i.qcFlags.length).map((i) => [i.id, i.qcFlags])));
  const [dupOf, setDupOf] = useState<Record<string, string>>({});
  const [hidden, setHidden] = useState(() => new Set(items.filter((i) => i.hidden).map((i) => i.id)));
  const [filter, setFilter] = useState<QcFlag | "all">("all");
  const [pending, start] = useTransition();
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  const flagged = items.filter((i) => flags[i.id]?.length);
  const shown = flagged.filter((i) => filter === "all" || flags[i.id].includes(filter));
  const counts = FLAG_ORDER.map((f) => [f, flagged.filter((i) => flags[i.id].includes(f)).length] as const).filter(([, n]) => n > 0);
  const running = phase.kind === "running";

  const run = async () => {
    const total = items.length;
    const rows: { id: string; m: Metrics; eyesClosed?: boolean }[] = [];
    let eyes: "ok" | "skipped" | "failed" = checkEyes ? "ok" : "skipped";
    let model: Awaited<ReturnType<typeof loadEyeModel>> | null = null;
    if (checkEyes) {
      setPhase({ kind: "running", done: 0, total, step: tr("Đang tải mô hình nhận diện khuôn mặt…", "Loading the face model…") });
      model = await loadEyeModel().catch(() => null);
      if (!model) eyes = "failed";
    }
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      setPhase({ kind: "running", done: i, total, step: tr("Đang kiểm tra", "Checking") });
      try {
        const thumb = await loadBitmap(studioMediaUrl(it.id, "thumb"));
        const m = measure(thumb);
        thumb.close();
        let closed: boolean | undefined;
        if (model) {
          const big = await loadBitmap(studioMediaUrl(it.id, "preview"), 1024).catch(() => null);
          if (big) {
            try {
              closed = eyesClosed(model, big);
            } catch {
              closed = undefined;
            }
            big.close();
          }
        }
        rows.push({ id: it.id, m, eyesClosed: closed });
      } catch {
        // Ảnh không tải được: bỏ qua
      }
      // Nhường luồng cho giao diện vẽ lại thanh tiến độ
      await new Promise((r) => setTimeout(r, 0));
    }
    model?.close();
    const res = judge(rows);
    const next = Object.fromEntries([...res.flags].filter(([, f]) => f.length));
    setFlags(next);
    setDupOf(Object.fromEntries(res.dupOf));
    setFilter("all");
    setPhase({ kind: "done", eyes });
    await saveQcFlags(albumId, [...res.flags].map(([id, f]) => ({ id, flags: f }))).catch(() => null);
  };

  const hide = (ids: string[], on: boolean) => {
    const before = hidden;
    setHidden((prev) => {
      const n = new Set(prev);
      ids.forEach((id) => (on ? n.add(id) : n.delete(id)));
      return n;
    });
    start(async () => {
      const r = await setMediaHidden(albumId, ids, on).catch(() => null);
      if (!r?.ok) setHidden(before);
    });
  };

  const visibleFlagged = shown.filter((i) => !hidden.has(i.id)).map((i) => i.id);

  return (
    <section className="card mt-10 space-y-4">
      <div>
        <h2 className="text-lg font-bold">
          <Icon name="search" /> {tr("Lọc ảnh lỗi trước khi gửi khách", "Catch bad photos before delivery")}
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          {tr(
            "Tìm ảnh mờ/rung, nhắm mắt, trùng hoặc gần giống (giữ lại tấm nét nhất), quá tối, cháy sáng. Chạy ngay trên máy của bạn, ảnh không gửi đi đâu. Bạn tự quyết ẩn hay giữ, không ảnh nào bị xóa.",
            "Finds blurry/shaky shots, closed eyes, duplicates or near-duplicates (keeps the sharpest), too dark, blown out. Runs on your device; no photo is sent anywhere. You decide what to hide; nothing is deleted.",
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={run} disabled={running || items.length === 0} className="btn-primary !px-5 !py-2.5 text-sm">
          {running
            ? tr("Đang kiểm tra…", "Checking…")
            : phase.kind === "done" || flagged.length
              ? tr(`Kiểm tra lại ${items.length} ảnh`, `Recheck ${items.length} photos`)
              : tr(`Kiểm tra ${items.length} ảnh`, `Check ${items.length} photos`)}
        </button>
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input type="checkbox" checked={checkEyes} onChange={(e) => setCheckEyes(e.target.checked)} disabled={running} className="h-4 w-4 accent-rose-500" />
          {tr("Tìm ảnh nhắm mắt", "Find closed eyes")}{" "}
          <span className="text-xs text-stone-500">{tr("(tải mô hình AI ~4MB lần đầu, chậm hơn)", "(downloads a ~4MB AI model the first time, slower)")}</span>
        </label>
      </div>

      {phase.kind === "running" && (
        <div>
          <p className="text-sm text-stone-600">
            {phase.step} {phase.done}/{phase.total}…
          </p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100">
            <div className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-[width]" style={{ width: `${(phase.done / Math.max(1, phase.total)) * 100}%` }} />
          </div>
          <p className="mt-1 text-xs text-stone-500">{tr("Giữ tab này mở cho tới khi xong.", "Keep this tab open until it finishes.")}</p>
        </div>
      )}
      {phase.kind === "done" && phase.eyes === "failed" && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {tr("Không tải được mô hình khuôn mặt (mạng chặn?), nên chưa kiểm tra nhắm mắt. Các lỗi khác vẫn đã kiểm tra.", "Could not load the face model (blocked network?), so closed eyes were not checked. Everything else was.")}
        </p>
      )}
      {phase.kind === "done" && flagged.length === 0 && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">✓ {tr("Không thấy ảnh lỗi nào.", "No problem photos found.")}</p>}

      {flagged.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")} className={chip(filter === "all")}>
              {tr("Tất cả", "All")} ({flagged.length})
            </button>
            {counts.map(([f, n]) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={chip(filter === f)}>
                {QL[f]} ({n})
              </button>
            ))}
            {visibleFlagged.length > 0 && (
              <button
                type="button"
                disabled={pending}
                onClick={() => confirm(tr(`Ẩn ${visibleFlagged.length} ảnh này khỏi khách? Bạn hiện lại được bất cứ lúc nào.`, `Hide these ${visibleFlagged.length} photos from clients? You can show them again any time.`)) && hide(visibleFlagged, true)}
                className="ml-auto whitespace-nowrap rounded-full bg-stone-900 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
              >
                {tr(`Ẩn ${visibleFlagged.length} ảnh khỏi khách`, `Hide ${visibleFlagged.length} photos from clients`)}
              </button>
            )}
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {shown.map((it) => {
              const isHidden = hidden.has(it.id);
              const keep = dupOf[it.id] ? byId.get(dupOf[it.id]) : null;
              return (
                <li key={it.id} className={`overflow-hidden rounded-xl bg-white ring-1 ring-stone-200 ${isHidden ? "opacity-60" : ""}`}>
                  <a href={studioMediaUrl(it.id, "preview")} target="_blank" rel="noopener noreferrer" className="relative block">
                    <img src={studioMediaUrl(it.id, "thumb")} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                    {isHidden && <span className="absolute left-1.5 top-1.5 rounded-full bg-stone-900/80 px-2 py-0.5 text-[10px] font-semibold text-white">{tr("Đã ẩn", "Hidden")}</span>}
                  </a>
                  <div className="space-y-1.5 p-2">
                    <div className="flex flex-wrap gap-1">
                      {(flags[it.id] as QcFlag[]).map((f) => (
                        <span key={f} className="rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                          {QL[f] ?? f}
                        </span>
                      ))}
                    </div>
                    {keep && (
                      <p className="flex items-center gap-1 text-[10px] text-stone-500">
                        {tr("giữ tấm", "keep")}
                        <img src={studioMediaUrl(keep.id, "thumb")} alt="" className="h-5 w-5 rounded object-cover" />
                      </p>
                    )}
                    <p className="truncate text-[10px] text-stone-500">{it.fileName ?? ""}</p>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => hide([it.id], !isHidden)}
                      className={`w-full rounded-full py-1 text-xs font-semibold ${isHidden ? "bg-white text-stone-700 ring-1 ring-stone-300" : "bg-stone-900 text-white"}`}
                    >
                      {isHidden ? tr("Hiện lại", "Show again") : tr("Ẩn khỏi khách", "Hide from clients")}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-stone-500">
            {tr(
              "Bộ lọc chỉ gợi ý: ảnh xóa phông mạnh, ảnh cố ý tối (low-key) hay khoảnh khắc nhắm mắt cười vẫn có thể bị đánh dấu. Bấm vào ảnh để xem to trước khi ẩn.",
              "These are only suggestions: strong bokeh, intentionally dark (low-key) photos or laughing with eyes closed may still be flagged. Tap a photo to view it large before hiding.",
            )}
          </p>
        </>
      )}
    </section>
  );
}

const chip = (on: boolean) =>
  `whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${on ? "bg-rose-500 text-white ring-rose-500" : "bg-white text-stone-700 ring-stone-200 hover:ring-rose-300"}`;

/** Nút Ẩn / Hiện trên từng ảnh ở lưới quản lý album */
export function HideButton({ albumId, id, hidden }: { albumId: string; id: string; hidden: boolean }) {
  const [pending, start] = useTransition();
  const tr = useTr();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => void (await setMediaHidden(albumId, [id], !hidden)))}
      className="rounded-full bg-black/40 px-2.5 py-1 backdrop-blur transition hover:bg-black/60"
    >
      {pending ? "…" : hidden ? tr("Hiện", "Show") : tr("Ẩn", "Hide")}
    </button>
  );
}
