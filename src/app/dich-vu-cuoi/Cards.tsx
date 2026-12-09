/* eslint-disable @next/next/no-img-element -- ảnh nhà cung cấp đã nén sẵn khi tải lên, phát qua /media */
import Link from "next/link";
import type { GooglePlace, GoogleRating } from "@/lib/google-places";
import { studioProfileImageUrl } from "@/lib/studio-tags";
import { formatKm, formatPrice, provinceName, vendorCategory, vendorImageUrl } from "@/lib/vendors";
import type { VendorCard } from "@/lib/vendors-public";

/** Sao đánh giá: 5 sao tô theo phần trăm */
export function Stars({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`relative inline-block leading-none tracking-[0.08em] ${className}`} aria-label={`${value.toFixed(1)} trên 5 sao`}>
      <span className="text-stone-300">★★★★★</span>
      <span className="absolute inset-0 overflow-hidden whitespace-nowrap text-amber-400" style={{ width: `${(value / 5) * 100}%` }}>
        ★★★★★
      </span>
    </span>
  );
}

/** "4,8 ★★★★★ (1.234) · Google" — luôn ghi nguồn Google Maps */
export function GoogleScore({ rating, count, size = "sm" }: { rating: number; count: number; size?: "sm" | "lg" }) {
  return (
    <span className={`inline-flex flex-wrap items-center gap-1.5 ${size === "lg" ? "text-base" : "text-xs"}`}>
      <b className="text-stone-900">{rating.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</b>
      <Stars value={rating} />
      <span className="text-stone-500">({count.toLocaleString("vi-VN")})</span>
      <span className="text-[11px] font-medium text-stone-400">· Google Maps</span>
    </span>
  );
}

export function VendorCardView({ v, rating, km }: { v: VendorCard; rating: GoogleRating | null; km: number | null }) {
  const cat = vendorCategory(v.category);
  const cover = v.images[0]?.key;
  return (
    <Link
      href={`/dich-vu-cuoi/${v.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-gradient-to-br from-rose-100 via-pink-50 to-amber-100">
        {cover ? (
          <img src={vendorImageUrl(cover, "sm")} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <span className="flex h-full items-center justify-center text-5xl" aria-hidden>
            {cat?.icon}
          </span>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] font-semibold text-rose-600 shadow-sm backdrop-blur">
          {cat?.icon} {cat?.label}
        </span>
        {km !== null && (
          <span className="absolute right-3 top-3 rounded-full bg-stone-900/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            📍 {formatKm(km)}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-semibold leading-snug text-stone-900 transition group-hover:text-rose-600">{v.name}</h3>
        {v.tagline && <p className="mt-1 line-clamp-2 text-sm text-stone-500">{v.tagline}</p>}
        <div className="mt-auto space-y-1.5 pt-3">
          {rating?.rating != null && <GoogleScore rating={rating.rating} count={rating.count} />}
          <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
            <span className="truncate">{v.address ? v.address : provinceName(v.province)}</span>
            {v.priceFrom != null && <span className="shrink-0 font-semibold text-stone-700">Từ {formatPrice(v.priceFrom)}</span>}
          </p>
        </div>
      </div>
    </Link>
  );
}

/** Kết quả gợi ý từ Google Maps: mở thẳng địa điểm trên Google Maps */
export function GoogleCard({ p, km }: { p: GooglePlace; km: number | null }) {
  const href = p.mapsUri ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name)}&query_place_id=${p.id}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="group flex h-full flex-col rounded-2xl border border-stone-200 bg-white p-4 transition hover:border-rose-200 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold leading-snug text-stone-900 group-hover:text-rose-600">{p.name}</h3>
        {km !== null && <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600">{formatKm(km)}</span>}
      </div>
      <p className="mt-1 line-clamp-2 text-xs text-stone-500">{p.address}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
        {p.rating != null ? <GoogleScore rating={p.rating} count={p.count} /> : <span className="text-xs text-stone-400">Chưa có đánh giá</span>}
        <span className="text-xs font-semibold text-rose-600">Xem trên Google Maps ↗</span>
      </div>
    </a>
  );
}

type StudioLite = { id: string; username: string; displayName: string; avatarKey: string | null; location: string | null; _count: { followers: number } };

/** Studio nhiếp ảnh trên web: avatar tròn + tên + khu vực, dẫn tới trang portfolio */
export function StudioMini({ s }: { s: StudioLite }) {
  const avatar = studioProfileImageUrl(s.id, "avatar", s.avatarKey);
  return (
    <Link
      href={`/studio/${s.username}`}
      className="flex w-56 shrink-0 items-center gap-3 rounded-2xl border border-stone-200 bg-white p-3 transition hover:border-rose-200 hover:shadow-md"
    >
      {avatar ? (
        <img src={avatar} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-400 to-orange-300 text-lg font-bold text-white">
          {s.displayName.trim()[0]?.toUpperCase()}
        </span>
      )}
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-stone-900">{s.displayName}</span>
        <span className="block truncate text-xs text-stone-500">{s.location || "Nhiếp ảnh gia"}</span>
        <span className="block text-[11px] text-stone-400">{s._count.followers} người theo dõi</span>
      </span>
    </Link>
  );
}
