import { SiteHeader } from "./Brand";
import { T } from "@/components/T";

type Section = Parameters<typeof SiteHeader>[0]["active"];

const pulse = "animate-pulse bg-stone-200/70";
const bar = `${pulse} rounded-xl`;

/** Ô ảnh/thẻ giữ chỗ (dùng trong loading.tsx) */
export function SkeletonCards({ kind, count = 6 }: { kind: "feed" | "grid" | "list"; count?: number }) {
  if (kind === "feed") {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-5">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="space-y-3 rounded-2xl bg-white/80 p-4 shadow-sm ring-1 ring-stone-100">
            <div className="flex items-center gap-3">
              <span className={`h-10 w-10 shrink-0 rounded-full ${pulse}`} />
              <span className="flex-1 space-y-2">
                <span className={`block h-3 w-1/3 ${bar}`} />
                <span className={`block h-2.5 w-1/5 ${bar}`} />
              </span>
            </div>
            <span className={`block h-3 w-4/5 ${bar}`} />
            <span className={`block aspect-[4/3] w-full ${bar}`} />
          </div>
        ))}
      </div>
    );
  }
  if (kind === "list") {
    return (
      <div className="space-y-3">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="flex items-center gap-3 rounded-2xl bg-white/80 p-4 shadow-sm ring-1 ring-stone-100">
            <span className={`h-12 w-12 shrink-0 ${bar}`} />
            <span className="flex-1 space-y-2">
              <span className={`block h-3.5 w-1/2 ${bar}`} />
              <span className={`block h-2.5 w-1/3 ${bar}`} />
            </span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`block ${i % 3 === 1 ? "aspect-[3/4]" : "aspect-square"} w-full ${bar}`} />
      ))}
    </div>
  );
}

/**
 * Khung chờ cho loading.tsx của các trang công khai: header thật + phần đầu trang + thẻ giữ chỗ.
 * Chạm vào link là khung này hiện ngay (có sẵn từ lượt tải trước), dữ liệu thật đổ vào sau,
 * thay vì đứng ở trang cũ chờ máy chủ render xong cả trang.
 */
export function RouteSkeleton({ active, kind }: { active?: Section; kind: "feed" | "grid" | "list" }) {
  return (
    <div className="br-theme relative isolate flex min-h-screen flex-col" aria-busy="true">
      <SiteHeader active={active} />
      <span className="sr-only" role="status">
        <T vi="Đang tải…" en="Loading…" />
      </span>
      <section className="app-hero mx-auto w-full max-w-6xl px-5 pb-6 pt-10">
        <span className={`block h-3 w-28 ${bar}`} />
        <span className={`mt-4 block h-9 w-2/3 max-w-md ${bar}`} />
        <span className={`mt-3 block h-3.5 w-1/2 max-w-sm ${bar}`} />
      </section>
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-20 sm:px-5">
        <SkeletonCards kind={kind} />
      </main>
    </div>
  );
}
