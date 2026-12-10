"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PROVINCES } from "@/lib/vendors";
import { Icon } from "@/components/MenuIcon";

/**
 * Chọn khu vực: "Gần tôi" (định vị trình duyệt, chỉ gửi tọa độ làm tròn ~1km lên URL) hoặc một tỉnh/thành.
 * base: các tham số khác của trang cần giữ (danh mục).
 */
export function AreaBar({
  base,
  provinceValue,
  near,
  nearLabel,
  autoLocate = false,
}: {
  base: Record<string, string>;
  provinceValue: string;
  near: boolean;
  nearLabel: string | null;
  /** Khách vừa hỏi "… gần đây": tự hỏi quyền vị trí một lần */
  autoLocate?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = (extra: Record<string, string>) => {
    const q = new URLSearchParams({ ...base, ...extra }).toString();
    start(() => router.push(q ? `/dich-vu-cuoi?${q}` : "/dich-vu-cuoi", { scroll: false }));
  };

  const locate = () => {
    setError(null);
    if (!("geolocation" in navigator)) return setError("Trình duyệt không hỗ trợ định vị, hãy chọn tỉnh/thành.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        go({ lat: pos.coords.latitude.toFixed(2), lng: pos.coords.longitude.toFixed(2) });
      },
      (err) => {
        setLocating(false);
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Bạn chưa cho phép định vị. Bật quyền vị trí cho trang này hoặc chọn tỉnh/thành bên cạnh."
            : "Không lấy được vị trí lúc này, hãy chọn tỉnh/thành.",
        );
      },
      { enableHighAccuracy: false, timeout: 12_000, maximumAge: 10 * 60_000 },
    );
  };

  const asked = useRef(false);
  useEffect(() => {
    if (!autoLocate || asked.current) return;
    asked.current = true;
    locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy một lần khi trang mở từ câu hỏi "gần đây"
  }, [autoLocate]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={locate}
          disabled={locating || pending}
          aria-pressed={near}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-sm transition disabled:opacity-60 ${
            near ? "bg-gradient-to-r from-rose-500 to-orange-400 text-white" : "border border-stone-200 bg-white text-stone-700 hover:border-rose-300"
          }`}
        >
          <span aria-hidden><Icon name="pin" /></span>
          {locating ? "Đang xác định vị trí…" : near ? (nearLabel ?? "Gần tôi") : "Gần tôi"}
        </button>
        <span className="text-xs text-stone-400">hoặc</span>
        <select
          aria-label="Chọn tỉnh / thành phố"
          value={near ? "" : provinceValue}
          onChange={(e) => go(e.target.value ? { tinh: e.target.value } : {})}
          className="rounded-full border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 shadow-sm outline-none transition focus:border-rose-300"
        >
          <option value="">{near ? "Chọn tỉnh / thành…" : "Toàn quốc"}</option>
          {PROVINCES.map((p) => (
            <option key={p.value} value={p.value}>
              {p.name}
            </option>
          ))}
        </select>
        {pending && <span className="h-4 w-4 animate-spin rounded-full border-2 border-rose-300 border-t-transparent" aria-label="Đang tải" />}
      </div>
      {error && <p className="mt-3 text-center text-sm text-rose-600">{error}</p>}
    </div>
  );
}
