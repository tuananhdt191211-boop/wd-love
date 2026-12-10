import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/MenuIcon";

export function PlanBadge({ plan }: { plan: "FREE" | "PREMIUM" | "VIP" }) {
  if (plan === "VIP")
    return <span className="shrink-0 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-semibold text-white"><Icon name="crown" /> VIP</span>;
  return plan === "PREMIUM" ? (
    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">★ Premium</span>
  ) : (
    <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">Miễn phí</span>
  );
}

export function Pill({ tone, children }: { tone: "red" | "green" | "amber" | "stone"; children: ReactNode }) {
  const c = {
    red: "bg-rose-100 text-rose-700",
    green: "bg-emerald-100 text-emerald-700",
    amber: "bg-amber-100 text-amber-800",
    stone: "bg-stone-100 text-stone-600",
  }[tone];
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${c}`}>{children}</span>;
}

/** Ô tìm kiếm GET (?q=...) giữ lại các tham số lọc khác qua input ẩn */
export function SearchBox({ placeholder, q, hidden = {} }: { placeholder: string; q: string; hidden?: Record<string, string> }) {
  return (
    <form className="flex gap-2">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <input name="q" defaultValue={q} placeholder={placeholder} className="field-input max-w-sm bg-white" />
      <button className="btn-secondary px-4 py-2">Tìm</button>
    </form>
  );
}

export function Pagination({ page, hasMore, href }: { page: number; hasMore: boolean; href: (page: number) => string }) {
  if (page === 1 && !hasMore) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      {page > 1 ? (
        <Link href={href(page - 1)} className="font-semibold text-brand">
          ← Trang trước
        </Link>
      ) : (
        <span />
      )}
      <span className="text-stone-500">Trang {page}</span>
      {hasMore ? (
        <Link href={href(page + 1)} className="font-semibold text-brand">
          Trang sau →
        </Link>
      ) : (
        <span />
      )}
    </div>
  );
}

/** Đọc ?trang= an toàn */
export function pageParam(v: string | string[] | undefined) {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n > 0 && n < 10_000 ? n : 1;
}

export function strParam(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 100) ?? "";
}
