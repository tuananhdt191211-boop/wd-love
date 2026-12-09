import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { PageIntro, SiteFooter, SiteHeader } from "@/components/site/Brand";
import type { GalleryItem } from "@/components/studio/MasonryGallery";
import { GallerySkeleton, LikedGallery, toMeta } from "@/components/studio/StudioServer";
import type { CreatorRole } from "@/generated/prisma/enums";
import { getCurrentUser } from "@/lib/dal";
import { getFollowingFeed } from "@/lib/studio-dal";
import { getClientRequests, getPublicFeed } from "@/lib/studio-public";
import { CREATOR_SPECIALTIES, SPECIALTIES_BY_ROLE, specialtyLabel, studioProfileImageUrl } from "@/lib/studio-tags";
import { Avatar } from "@/components/studio/MasonryGallery";
import { zaloLink } from "@/components/studio/StudioServer";

export const metadata: Metadata = {
  title: "Khám phá Studio",
  description: "Tác phẩm của các nhiếp ảnh gia và họa sĩ: ảnh cưới, chân dung, phong cảnh, tranh sơn dầu, màu nước… Tìm người chụp, người vẽ cho ngày vui của bạn.",
};

type Search = Record<string, string | string[] | undefined>;
type Filters = { tab?: string; nghe?: string; chuyenMon?: string; can?: string; sap?: string; sau?: string };

const ROLES: [param: string, role: "PHOTOGRAPHER" | "ARTIST", label: string][] = [
  ["nhiep-anh", "PHOTOGRAPHER", "📷 Nhiếp ảnh"],
  ["hoa-si", "ARTIST", "🎨 Hội họa"],
];

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function parse(sp: Search): Filters {
  const nghe = one(sp.nghe);
  const chuyenMon = one(sp["chuyen-mon"]);
  const can = one(sp.can);
  const sau = one(sp.sau);
  const tab = one(sp.tab);
  return {
    tab: tab === "dang-theo-doi" || tab === "khach" ? tab : undefined,
    nghe: ROLES.some(([p]) => p === nghe) ? nghe : undefined,
    chuyenMon: CREATOR_SPECIALTIES.some((s) => s.value === chuyenMon) ? chuyenMon : undefined,
    can: SPECIALTIES_BY_ROLE.CLIENT.some((s) => s.value === can) ? can : undefined,
    sap: one(sp.sap) === "noi-bat" ? "noi-bat" : undefined,
    sau: sau && /^[a-z0-9]{10,40}$/.test(sau) ? sau : undefined,
  };
}

/** Link giữ nguyên các bộ lọc khác, bỏ con trỏ trang (trừ khi truyền `sau`) */
function href(f: Filters, patch: Partial<Filters>) {
  const next = { ...f, sau: undefined, ...patch };
  const q = new URLSearchParams();
  if (next.tab) q.set("tab", next.tab);
  if (next.nghe) q.set("nghe", next.nghe);
  if (next.chuyenMon) q.set("chuyen-mon", next.chuyenMon);
  if (next.can) q.set("can", next.can);
  if (next.sap) q.set("sap", next.sap);
  if (next.sau) q.set("sau", next.sau);
  const s = q.toString();
  return s ? `/kham-pha?${s}` : "/kham-pha";
}

function Chip({ href: to, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={to}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition ${
        active ? "bg-rose-600 text-white shadow-sm" : "bg-white text-stone-600 ring-1 ring-stone-200 hover:text-stone-900"
      }`}
    >
      {children}
    </Link>
  );
}

/** Phần chung của feed công khai (cache) và feed đang theo dõi (theo người dùng) */
type FeedRow = {
  id: string;
  width: number;
  height: number;
  caption: string | null;
  likeCount: number;
  metadata: unknown;
  album: { slug: string; title: string; profile: { id: string; username: string; displayName: string; role: CreatorRole; avatarKey: string | null } };
};

function toGallery(items: FeedRow[]): GalleryItem[] {
  return items.map((m) => ({
    id: m.id,
    width: m.width,
    height: m.height,
    caption: m.caption,
    likeCount: m.likeCount,
    metadata: toMeta(m.metadata),
    author: {
      username: m.album.profile.username,
      displayName: m.album.profile.displayName,
      role: m.album.profile.role,
      avatarUrl: studioProfileImageUrl(m.album.profile.id, "avatar", m.album.profile.avatarKey),
    },
    album: { href: `/studio/${m.album.profile.username}/${m.album.slug}`, title: m.album.title },
  }));
}

function Pager({ f, nextCursor }: { f: Filters; nextCursor: string | null }) {
  if (!f.sau && !nextCursor) return null;
  return (
    <div className="mt-10 flex justify-center gap-3">
      {f.sau && (
        <Link href={href(f, {})} className="btn-secondary">
          ↑ Về đầu
        </Link>
      )}
      {nextCursor && (
        <Link href={href(f, { sau: nextCursor })} className="btn-secondary">
          Xem thêm →
        </Link>
      )}
    </div>
  );
}

function Tabs({ f }: { f: Filters }) {
  return (
    <div className="-mx-3 mb-5 flex justify-center gap-5 overflow-x-auto whitespace-nowrap border-b border-stone-200 px-3 text-sm font-semibold sm:gap-6">
      {(
        [
          [undefined, "Dành cho bạn"],
          ["dang-theo-doi", "Đang theo dõi"],
          ["khach", "🤝 Khách tìm thợ"],
        ] as const
      ).map(([tab, label]) => (
        <Link
          key={label}
          href={href({}, { tab })}
          scroll={false}
          aria-current={f.tab === tab ? "page" : undefined}
          className={`-mb-px border-b-2 pb-3 transition ${f.tab === tab ? "border-rose-500 text-rose-600" : "border-transparent text-stone-500 hover:text-stone-900"}`}
        >
          {label}
        </Link>
      ))}
    </div>
  );
}

/** Tab "Khách tìm thợ": hồ sơ khách hàng công khai, lọc theo nhu cầu (dữ liệu cache) */
async function ClientRequests({ f }: { f: Filters }) {
  const { items, nextCursor } = await getClientRequests({ need: f.can, cursor: f.sau });
  return (
    <>
      <p className="mx-auto mb-4 max-w-xl text-center text-sm text-stone-600">
        Cô dâu chú rể và khách hàng đang tìm thợ chụp, họa sĩ. Xem nhu cầu rồi liên hệ trực tiếp qua Zalo hoặc trang của họ.
      </p>
      <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:flex-wrap sm:justify-center">
        <Chip href={href(f, { can: undefined })} active={!f.can}>
          Mọi nhu cầu
        </Chip>
        {SPECIALTIES_BY_ROLE.CLIENT.map((s) => (
          <Chip key={s.value} href={href(f, { can: s.value })} active={f.can === s.value}>
            {s.label}
          </Chip>
        ))}
      </div>
      {items.length > 0 ? (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <li key={c.id} className="flex flex-col rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-200/70">
              <Link href={`/studio/${c.username}`} className="flex items-center gap-3">
                <Avatar name={c.displayName} url={studioProfileImageUrl(c.id, "avatar", c.avatarKey)} size={44} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-stone-900 hover:text-rose-600">{c.displayName}</span>
                  <span className="block truncate text-xs text-stone-500">
                    {c.location ? `📍 ${c.location} · ` : ""}
                    {c.updatedAt.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}
                  </span>
                </span>
              </Link>
              {c.specialties.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {c.specialties.map((s) => (
                    <span key={s} className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-100">
                      {specialtyLabel(s)}
                    </span>
                  ))}
                </div>
              )}
              {c.bio && <p className="mt-3 line-clamp-4 whitespace-pre-line break-words text-sm leading-relaxed text-stone-700">{c.bio}</p>}
              <div className="mt-auto flex gap-2 pt-4">
                <Link href={`/studio/${c.username}`} className="btn-secondary flex-1 py-1.5 text-sm">
                  Xem hồ sơ
                </Link>
                {c.contactZalo && (
                  <a href={zaloLink(c.contactZalo)} target="_blank" rel="noopener noreferrer" className="btn-primary flex-1 py-1.5 text-sm">
                    Nhắn Zalo
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 rounded-3xl bg-white p-10 text-center text-sm text-stone-500 shadow-sm">
          {f.sau ? "Hết rồi." : "Chưa có khách nào đăng nhu cầu này."}
        </p>
      )}
      <Pager f={f} nextCursor={nextCursor} />
      <p className="mt-8 text-center text-sm text-stone-500">
        Bạn đang tìm thợ?{" "}
        <Link href="/quan-ly/studio" className="font-semibold text-rose-600 hover:underline">
          Tạo hồ sơ khách hàng →
        </Link>
      </p>
    </>
  );
}

/** Tab "Đang theo dõi": theo từng người nên không cache; nằm trong Suspense của trang */
async function FollowingFeed({ f }: { f: Filters }) {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-3xl bg-white p-10 text-center shadow-sm">
        <p className="font-semibold">Đăng nhập để xem tác phẩm mới từ các Studio bạn theo dõi</p>
        <Link href={`/dang-nhap?next=${encodeURIComponent("/kham-pha?tab=dang-theo-doi")}`} className="btn-primary mt-5">
          Đăng nhập
        </Link>
      </div>
    );
  }
  const { items, nextCursor } = await getFollowingFeed(user.id, f.sau);
  return (
    <>
      <LikedGallery
        items={toGallery(items)}
        showAuthor
        emptyText={f.sau ? "Hết tác phẩm rồi." : "Bạn chưa theo dõi Studio nào, hoặc họ chưa đăng tác phẩm mới. Bấm “+ Theo dõi” trên trang cá nhân của họ nhé."}
      />
      <Pager f={f} nextCursor={nextCursor} />
    </>
  );
}

async function Feed({ searchParams }: { searchParams: Promise<Search> }) {
  const f = parse(await searchParams);
  if (f.tab === "dang-theo-doi") {
    return (
      <>
        <Tabs f={f} />
        <FollowingFeed f={f} />
      </>
    );
  }

  if (f.tab === "khach") {
    return (
      <>
        <Tabs f={f} />
        <ClientRequests f={f} />
      </>
    );
  }

  const role = ROLES.find(([p]) => p === f.nghe)?.[1];
  // Thẻ chuyên môn đổi theo nghề đang lọc
  const tags = role ? SPECIALTIES_BY_ROLE[role] : CREATOR_SPECIALTIES;
  const { items, nextCursor } = await getPublicFeed({
    role,
    specialty: f.chuyenMon,
    sort: f.sap === "noi-bat" ? "popular" : "newest",
    cursor: f.sau,
  });

  return (
    <>
      <Tabs f={f} />
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Chip href={href(f, { nghe: undefined })} active={!f.nghe}>
            Tất cả
          </Chip>
          {ROLES.map(([p, r, label]) => (
            <Chip
              key={p}
              href={href(f, { nghe: p, chuyenMon: SPECIALTIES_BY_ROLE[r].some((s) => s.value === f.chuyenMon) ? f.chuyenMon : undefined })}
              active={f.nghe === p}
            >
              {label}
            </Chip>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-stone-300 sm:block" aria-hidden />
          <Chip href={href(f, { sap: undefined })} active={!f.sap}>
            Mới nhất
          </Chip>
          <Chip href={href(f, { sap: "noi-bat" })} active={f.sap === "noi-bat"}>
            Nổi bật
          </Chip>
        </div>
        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:flex-wrap sm:justify-center">
          <Chip href={href(f, { chuyenMon: undefined })} active={!f.chuyenMon}>
            Mọi chuyên môn
          </Chip>
          {tags.map((s) => (
            <Chip key={s.value} href={href(f, { chuyenMon: s.value })} active={f.chuyenMon === s.value}>
              {s.label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="mt-8">
        <LikedGallery
          items={toGallery(items)}
          showAuthor
          emptyText={f.sau ? "Hết tác phẩm rồi." : "Chưa có tác phẩm nào phù hợp bộ lọc này."}
        />
      </div>
      <Pager f={f} nextCursor={nextCursor} />
    </>
  );
}

export default function ExplorePage({ searchParams }: PageProps<"/kham-pha">) {
  return (
    <div className="br-theme relative isolate flex min-h-screen flex-col">
      <SiteHeader active="kham-pha" />
      <section className="mx-auto w-full max-w-6xl px-5 pb-8 pt-12">
        <PageIntro eyebrow="Creator Studio" title="Khám phá" accent="tác phẩm">
          Ảnh của các nhiếp ảnh gia và tranh của các họa sĩ trong cộng đồng. Thả tim tác phẩm bạn thích, theo dõi người sáng tác và liên
          hệ trực tiếp qua Zalo.
        </PageIntro>
      </section>
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-16 sm:px-5">
        <Suspense fallback={<GallerySkeleton />}>
          <Feed searchParams={searchParams} />
        </Suspense>
        <section className="mt-16 rounded-3xl bg-white p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold">Bạn là nhiếp ảnh gia, họa sĩ hay đang tìm thợ?</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-stone-600">
            Mở Studio miễn phí để khoe tác phẩm, trả ảnh cho khách bằng album khóa PIN. Đang tìm người chụp, người vẽ thì tạo hồ sơ khách hàng để thợ tìm đến bạn.
          </p>
          <Link href="/quan-ly/studio" className="btn-primary mt-5">
            Tạo hồ sơ Studio
          </Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
