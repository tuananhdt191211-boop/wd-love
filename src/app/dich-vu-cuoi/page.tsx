import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { SiteFooter, SiteHeader, display } from "@/components/site/Brand";
import { mapsKey, placeRating, searchPlaces } from "@/lib/google-places";
import { SITE_NAME } from "@/lib/site";
import {
  distanceKm,
  inVietnam,
  isProvince,
  isVendorCategory,
  locationMatches,
  nearestProvince,
  province as findProvince,
  PROVINCES,
  VENDOR_CATEGORIES,
  VENDOR_LIMITS,
  vendorCategory,
  type VendorCategory,
} from "@/lib/vendors";
import { getPhotographerStudios, getVendors } from "@/lib/vendors-public";
import { AreaBar } from "./AreaBar";
import { GoogleCard, StudioMini, VendorCardView } from "./Cards";

// Đọc ?muc= ?tinh= ?lat= ?lng= theo từng request; danh sách đã cache trong vendors-public.ts
export const instant = false;

export const metadata: Metadata = {
  title: "Dịch vụ cưới quanh bạn",
  description: `Tìm studio chụp ảnh cưới, váy cưới, trang điểm, hoa cưới, nhà hàng tiệc cưới… gần bạn, kèm đánh giá Google Maps. Danh bạ nhà cung cấp trên ${SITE_NAME}.`,
};

type At = { lat: number; lng: number };
type Province = (typeof PROVINCES)[number];
type Area = { kind: "near"; at: At; province: Province } | { kind: "province"; province: Province } | null;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function parseArea(sp: Record<string, string | string[] | undefined>): Area {
  const lat = Number(one(sp.lat));
  const lng = Number(one(sp.lng));
  if (one(sp.lat) && one(sp.lng) && Number.isFinite(lat) && Number.isFinite(lng) && inVietnam(lat, lng)) {
    const at = { lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100 };
    return { kind: "near", at, province: nearestProvince(at) };
  }
  const tinh = one(sp.tinh);
  return isProvince(tinh) ? { kind: "province", province: findProvince(tinh)! } : null;
}

export default async function VendorsPage({ searchParams }: PageProps<"/dich-vu-cuoi">) {
  const sp = await searchParams;
  const rawCat = one(sp.muc);
  const category = isVendorCategory(rawCat) ? rawCat : null;
  const area = parseArea(sp);
  const areaParams: Record<string, string> =
    area?.kind === "near" ? { lat: String(area.at.lat), lng: String(area.at.lng) } : area ? { tinh: area.province.value } : {};
  const href = (cat: string | null) => {
    const q = new URLSearchParams({ ...(cat && { muc: cat }), ...areaParams }).toString();
    return q ? `/dich-vu-cuoi?${q}` : "/dich-vu-cuoi";
  };
  const cat = category ? vendorCategory(category)! : null;
  const where = area?.kind === "near" ? `gần bạn (${area.province.name})` : area ? area.province.name : "toàn quốc";
  const key = `${category}|${JSON.stringify(areaParams)}`;

  return (
    <div className="br-theme relative isolate flex min-h-screen flex-col">
      <SiteHeader active="dich-vu-cuoi" />

      <section className="relative mx-auto w-full max-w-6xl px-5 pb-8 pt-14 text-center sm:pt-20">
        <div className="pointer-events-none absolute inset-x-0 -top-10 -z-10 mx-auto h-72 max-w-3xl rounded-full bg-[radial-gradient(closest-side,rgb(251_113_133/0.28),transparent)] blur-2xl" aria-hidden />
        <p className="br-eyebrow justify-center">Dịch vụ cưới</p>
        <h1 className={`${display.className} mt-5 text-[2.5rem] leading-[1.08] sm:text-6xl`}>
          Mọi thứ cho ngày cưới, <em className="br-grad-text pr-1">ngay quanh bạn</em>
        </h1>
        <p className="mx-auto mt-5 max-w-xl leading-relaxed text-stone-500">
          Studio chụp ảnh, váy cưới, trang điểm, hoa, tráp ăn hỏi, nhà hàng… được gợi ý theo vị trí của bạn hoặc tỉnh/thành bạn chọn, kèm đánh giá
          thật từ Google Maps.
        </p>
        <div className="mt-7">
          <AreaBar
            base={category ? { muc: category } : {}}
            provinceValue={area?.kind === "province" ? area.province.value : ""}
            near={area?.kind === "near"}
            nearLabel={area?.kind === "near" ? `Gần tôi · ${area.province.name}` : null}
          />
        </div>
      </section>

      <nav className="mx-auto w-full max-w-6xl px-5" aria-label="Loại dịch vụ">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:flex-wrap sm:justify-center">
          {[{ value: null, label: "Tất cả", icon: "✨" } as const, ...VENDOR_CATEGORIES].map((c) => (
            <Link key={c.value ?? "all"} href={href(c.value)} scroll={false} aria-current={c.value === category ? "page" : undefined} className="br-chip shrink-0">
              <span aria-hidden>{c.icon}</span> {c.label}
            </Link>
          ))}
        </div>
      </nav>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-14 px-5 pb-20 pt-10">
        <Suspense key={key} fallback={<GridSkeleton />}>
          <Directory category={category} area={area} title={`${cat ? cat.label : "Nhà cung cấp"} ${where}`} />
        </Suspense>

        {(!category || category === "chup-anh") && (
          <Suspense key={`s${key}`} fallback={null}>
            <Studios area={area} />
          </Suspense>
        )}

        {cat && area && (
          <Suspense key={`g${key}`} fallback={<GridSkeleton small />}>
            <GoogleSuggestions category={category!} query={cat.google} area={area} />
          </Suspense>
        )}
        {cat && !area && (
          <p className="rounded-3xl border border-dashed border-stone-200 bg-white/60 p-6 text-center text-sm text-stone-500">
            Bấm <b>📍 Gần tôi</b> hoặc chọn tỉnh/thành để xem thêm gợi ý {cat.label.toLowerCase()} từ Google Maps.
          </p>
        )}

        <JoinCta />
      </main>
      <SiteFooter />
    </div>
  );
}

function GridSkeleton({ small = false }: { small?: boolean }) {
  return (
    <div className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 ${small ? "" : "xl:grid-cols-4"}`}>
      {Array.from({ length: small ? 3 : 8 }, (_, i) => (
        <div key={i} className={`animate-pulse rounded-3xl bg-white/70 ${small ? "h-28" : "h-72"}`} />
      ))}
    </div>
  );
}

function SectionHead({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className={`${display.className} text-2xl text-stone-900 sm:text-3xl`}>{title}</h2>
        {note && <p className="mt-1 text-sm text-stone-500">{note}</p>}
      </div>
      {children}
    </div>
  );
}

/** Danh bạ riêng: lọc theo khu vực, sắp theo khoảng cách khi khách dùng định vị */
async function Directory({ category, area, title }: { category: VendorCategory | null; area: Area; title: string }) {
  const all = await getVendors(category);
  const withKm = all.map((v) => ({ v, km: area?.kind === "near" && v.lat != null && v.lng != null ? distanceKm(area.at, { lat: v.lat, lng: v.lng }) : null }));
  const list = (
    area?.kind === "near"
      ? withKm
          .filter(({ v, km }) => (km !== null ? km <= VENDOR_LIMITS.nearKm : v.province === area.province.value))
          .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity))
      : area
        ? withKm.filter(({ v }) => v.province === area.province.value)
        : withKm
  ).slice(0, 48);
  const ratings = await Promise.all(list.map(({ v }) => placeRating(v.googlePlaceId)));

  return (
    <section>
      <SectionHead title={title} note={list.length ? `${list.length} nhà cung cấp đã được ${SITE_NAME} duyệt` : undefined} />
      {list.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map(({ v, km }, i) => (
            <VendorCardView key={v.id} v={v} km={km} rating={ratings[i]} />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-stone-200 bg-white/60 p-8 text-center">
          <p className="text-3xl" aria-hidden>
            🔍
          </p>
          <p className="mt-2 font-semibold text-stone-800">Chưa có nhà cung cấp nào ở đây trên {SITE_NAME}</p>
          <p className="mt-1 text-sm text-stone-500">
            {area ? "Xem gợi ý từ Google Maps bên dưới, hoặc thử khu vực khác." : "Hãy chọn khu vực hoặc loại dịch vụ khác."}
          </p>
        </div>
      )}
    </section>
  );
}

/** Studio nhiếp ảnh có trang portfolio trên web, khớp khu vực theo ô "Khu vực" của Studio */
async function Studios({ area }: { area: Area }) {
  const all = await getPhotographerStudios();
  const list = (area ? all.filter((s) => locationMatches(s.location, area.province.value)) : all).slice(0, 16);
  if (!list.length) return null;
  return (
    <section>
      <SectionHead title={`Studio nhiếp ảnh ${area ? `ở ${area.province.name}` : `trên ${SITE_NAME}`}`} note="Xem portfolio, album mẫu và nhắn trực tiếp cho thợ">
        <Link href="/kham-pha" className="text-sm font-semibold text-rose-600 hover:underline">
          Khám phá thêm →
        </Link>
      </SectionHead>
      <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:thin]">
        {list.map((s) => (
          <StudioMini key={s.id} s={s} />
        ))}
      </div>
    </section>
  );
}

/** Lớp thứ hai: tìm trực tiếp trên Google Maps quanh khách (bỏ các nơi đã có trong danh bạ) */
async function GoogleSuggestions({ category, query, area }: { category: VendorCategory; query: string; area: NonNullable<Area> }) {
  if (!(await mapsKey())) return null;
  const center = area.kind === "near" ? area.at : area.province;
  const [places, listed] = await Promise.all([
    searchPlaces(area.kind === "near" ? query : `${query} ${area.province.name}`, center, area.kind === "near" ? 15 : 30),
    getVendors(category),
  ]);
  const known = new Set(listed.map((v) => v.googlePlaceId).filter(Boolean));
  const list = places
    .filter((p) => !known.has(p.id))
    .map((p) => ({ p, km: area.kind === "near" && p.lat != null && p.lng != null ? distanceKm(area.at, { lat: p.lat, lng: p.lng }) : null }))
    .sort((a, b) => (b.p.rating ?? 0) * Math.log10(b.p.count + 10) - (a.p.rating ?? 0) * Math.log10(a.p.count + 10));
  if (!list.length) return null;
  return (
    <section>
      <SectionHead
        title="Gợi ý thêm từ Google Maps"
        note={`Xếp theo điểm và số lượt đánh giá · ${area.kind === "near" ? "trong khoảng 15 km quanh bạn" : area.province.name}`}
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map(({ p, km }) => (
          <GoogleCard key={p.id} p={p} km={km} />
        ))}
      </div>
      <p className="mt-4 text-xs text-stone-400">
        Dữ liệu địa điểm và đánh giá © Google Maps. {SITE_NAME} không xác minh các địa điểm này; hãy xem kỹ đánh giá trước khi đặt.
      </p>
    </section>
  );
}

function JoinCta() {
  return (
    <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-rose-500 via-rose-500 to-orange-400 p-8 text-white shadow-xl sm:p-12">
      <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/15 blur-2xl" aria-hidden />
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/80">Dành cho nhà cung cấp</p>
      <h2 className={`${display.className} mt-3 max-w-xl text-3xl leading-tight sm:text-4xl`}>Bạn có studio, tiệm váy cưới hay dịch vụ tiệc cưới?</h2>
      <p className="mt-3 max-w-xl text-white/90">
        Đăng trang giới thiệu miễn phí, gắn với Google Maps để hiện sao đánh giá, và đến đúng các cặp đôi đang tìm dịch vụ gần bạn.
      </p>
      <Link href="/quan-ly/dich-vu/moi" className="mt-6 inline-flex rounded-full bg-white px-6 py-3 text-sm font-semibold text-rose-600 shadow-md transition hover:scale-[1.03]">
        Đăng ký nhà cung cấp →
      </Link>
    </section>
  );
}
