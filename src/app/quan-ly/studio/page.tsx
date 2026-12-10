/* eslint-disable @next/next/no-img-element -- ảnh Studio phát qua route có kiểm tra quyền, đã đổi cỡ sẵn */
import Link from "next/link";
import { ProfileImages } from "@/components/studio/ProfileImages";
import { CreateAlbumForm, StudioProfileForm } from "@/components/studio/StudioForms";
import { requireUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { getMyStudioProfile } from "@/lib/studio-dal";
import { creatorWeekStats } from "@/lib/trending";
import { ROLE_CHIP, ROLE_ICON, ROLE_LABEL, STUDIO_LIMITS, formatBytes, isCreatorRole, studioMediaUrl, studioProfileImageUrl } from "@/lib/studio-tags";
import { Icon } from "@/components/MenuIcon";

export const metadata = { title: "Creator Studio" };

const VIS_BADGE = {
  PUBLIC: ["Công khai", "bg-emerald-50 text-emerald-800"],
  PASSCODE: ["Khóa PIN", "bg-amber-50 text-amber-800"],
  PRIVATE: ["Riêng tư", "bg-stone-100 text-stone-600"],
} as const;

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card">
      <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

type Profile = NonNullable<Awaited<ReturnType<typeof getMyStudioProfile>>>;

/** Tương tác 7 ngày qua so với 7 ngày trước đó (chỉ chủ Studio xem, không cache) */
async function WeekStats({ profileId }: { profileId: string }) {
  const { cur, prev } = await creatorWeekStats(profileId);
  const rows = [
    ["♥ Lượt thích", cur.likes, prev.likes],
    ["Lượt xem", cur.views, prev.views],
    ["Lượt lưu", cur.saves, prev.saves],
    ["Bình luận", cur.comments, prev.comments],
    ["Theo dõi mới", cur.follows, prev.follows],
  ] as const;
  const delta = (a: number, b: number) => {
    if (a === b) return { text: "như tuần trước", cls: "text-stone-400" };
    if (!b) return { text: "mới tuần này", cls: "text-emerald-600" };
    const pct = Math.round(((a - b) / b) * 100);
    return pct > 0 ? { text: `▲ ${pct}% so với tuần trước`, cls: "text-emerald-600" } : { text: `▼ ${-pct}% so với tuần trước`, cls: "text-rose-600" };
  };
  return (
    <section className="mt-6">
      <h2 className="mb-2 flex items-baseline gap-2 font-bold">
        Tuần này <span className="text-xs font-normal text-stone-500">7 ngày gần nhất · ảnh hay được thích, lưu, xem sẽ lên mục Nổi bật tuần ở Khám phá</span>
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {rows.map(([label, a, b]) => {
          const d = delta(a, b);
          return (
            <div key={label} className="card !p-4">
              <p className="text-xs font-semibold text-stone-500">{label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{a.toLocaleString("vi-VN")}</p>
              <p className={`mt-0.5 text-[11px] font-semibold ${d.cls}`}>{d.text}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

const TABS = [
  { key: "album", label: "Album" },
  { key: "ho-so", label: "Hồ sơ & ảnh" },
] as const;

/** Các bước để hồ sơ trông "đầy đủ" trên trang /studio và Khám phá */
function checklist(p: Profile) {
  const creator = isCreatorRole(p.role);
  const items = [
    { done: !!p.avatarKey, label: "Ảnh đại diện" },
    { done: !!p.coverKey, label: "Ảnh bìa" },
    { done: (p.bio ?? "").trim().length >= 40, label: creator ? "Giới thiệu (từ 40 ký tự)" : "Mô tả nhu cầu (từ 40 ký tự)" },
    { done: p.specialties.length > 0, label: creator ? "Thẻ chuyên môn" : "Thẻ nhu cầu" },
    { done: !!(p.contactZalo || p.websiteUrl || p.instagramUrl || p.facebookUrl || p.tiktokUrl), label: "Zalo hoặc một liên kết" },
  ];
  if (creator) items.push({ done: p.albums.some((a) => a._count.items > 0), label: "Album đầu tiên có ảnh" });
  return items;
}

function Checklist({ profile }: { profile: Profile }) {
  const items = checklist(profile);
  const done = items.filter((i) => i.done).length;
  if (done === items.length) return null;
  const pct = Math.round((done / items.length) * 100);
  return (
    <section className="card mt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">Hoàn thiện hồ sơ</h2>
        <span className="text-sm font-semibold text-rose-600">
          {done}/{items.length} bước
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400" style={{ width: `${Math.max(pct, 4)}%` }} />
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {items.map((i) => (
          <li key={i.label}>
            <Link
              href={i.label.startsWith("Album") ? "/quan-ly/studio?tab=album#tao-album" : "/quan-ly/studio?tab=ho-so"}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                i.done ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600 hover:bg-rose-50 hover:text-rose-700"
              }`}
            >
              {i.done ? "✓" : "○"} {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProfileTab({ profile }: { profile: Profile }) {
  return (
    <div className="space-y-6">
      <section className="card">
        <h2 className="text-lg font-bold">{isCreatorRole(profile.role) ? "Ảnh hồ sơ & watermark" : "Ảnh hồ sơ"}</h2>
        <div className="mt-4">
          <ProfileImages
            avatarUrl={studioProfileImageUrl(profile.id, "avatar", profile.avatarKey)}
            coverUrl={studioProfileImageUrl(profile.id, "cover", profile.coverKey)}
            watermarkUrl={studioProfileImageUrl(profile.id, "watermark", profile.watermarkKey)}
            watermark={isCreatorRole(profile.role)}
          />
        </div>
      </section>
      <StudioProfileForm
        profile={{
          username: profile.username,
          displayName: profile.displayName,
          role: profile.role,
          bio: profile.bio,
          contactZalo: profile.contactZalo,
          location: profile.location,
          websiteUrl: profile.websiteUrl,
          instagramUrl: profile.instagramUrl,
          facebookUrl: profile.facebookUrl,
          tiktokUrl: profile.tiktokUrl,
          specialties: profile.specialties,
          isPublic: profile.isPublic,
        }}
      />
    </div>
  );
}

function AlbumTab({ profile }: { profile: Profile }) {
  const photoCount = profile.albums.reduce((n, a) => n + a._count.items, 0);
  const usedPct = Math.min(100, (Number(profile.storageBytes) / Number(STUDIO_LIMITS.MAX_STORAGE_BYTES)) * 100);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Album" value={profile.albums.length.toLocaleString("vi-VN")} />
        <StatCard label="Ảnh" value={photoCount.toLocaleString("vi-VN")} />
        <StatCard label="Người theo dõi" value={profile._count.followers.toLocaleString("vi-VN")} />
        <div className="card">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Dung lượng</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{formatBytes(profile.storageBytes)}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-valuenow={Math.round(usedPct)} aria-valuemin={0} aria-valuemax={100}>
            <div className={`h-full rounded-full ${usedPct > 90 ? "bg-red-500" : "bg-rose-500"}`} style={{ width: `${Math.max(usedPct, 1)}%` }} />
          </div>
          <p className="mt-1 text-xs text-stone-500">trên {formatBytes(STUDIO_LIMITS.MAX_STORAGE_BYTES)}</p>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <section>
          <h2 className="text-xl font-bold">Album của bạn</h2>
          {profile.albums.length > 0 ? (
            <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {profile.albums.map((a) => {
                const [label, cls] = VIS_BADGE[a.visibility];
                const cover = a.items[0]?.id;
                return (
                  <li key={a.id}>
                    <Link href={`/quan-ly/studio/${a.id}`} className="group block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-stone-200/70 transition hover:-translate-y-0.5 hover:shadow-md">
                      <div className="aspect-[4/3] bg-gradient-to-br from-rose-100 to-orange-100">
                        {cover ? (
                          <img src={studioMediaUrl(cover)} alt="" loading="lazy" className="h-full w-full object-cover" />
                        ) : (
                          <span className="flex h-full items-center justify-center text-3xl opacity-60" aria-hidden>
                            <Icon name="image" />
                          </span>
                        )}
                      </div>
                      <div className="p-3">
                        <p className="truncate font-semibold">{a.title}</p>
                        <p className="mt-1 flex items-center justify-between gap-2 text-xs">
                          <span className={`rounded-full px-2 py-0.5 font-semibold ${cls}`}>{label}</span>
                          <span className="text-stone-500">{a._count.items} ảnh</span>
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="card mt-4 text-center text-sm text-stone-500">
              <p className="text-3xl" aria-hidden>
                <Icon name="image" />
              </p>
              <p className="mt-2">Chưa có album nào. Tạo album đầu tiên ở khung “Tạo album mới”, rồi tải ảnh lên.</p>
            </div>
          )}
        </section>
        <section id="tao-album" className="card scroll-mt-24 lg:sticky lg:top-24">
          <h2 className="text-lg font-bold">＋ Tạo album mới</h2>
          <p className="mt-1 text-xs text-stone-500">Album công khai để khoe tác phẩm, khóa PIN để trả ảnh cho khách.</p>
          <div className="mt-4">
            <CreateAlbumForm />
          </div>
        </section>
      </div>
    </>
  );
}

export default async function StudioDashboardPage({ searchParams }: PageProps<"/quan-ly/studio">) {
  const [user, profile, sp] = await Promise.all([requireUser(), getMyStudioProfile(), searchParams]);

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-rose-600">Creator Studio</p>
        <h1 className="mt-2 text-3xl font-bold">Tạo hồ sơ Studio</h1>
        <p className="mt-2 text-stone-600">
          <b>Nhiếp ảnh gia, họa sĩ:</b> trang cá nhân để khoe tác phẩm trên Khám phá, album khóa PIN trả ảnh cho khách, watermark logo, bán bản gốc. Miễn
          phí {formatBytes(STUDIO_LIMITS.MAX_STORAGE_BYTES)}.
          <br />
          <b>Khách hàng:</b> đăng nhu cầu (chụp cưới, vẽ chân dung…) để thợ tìm đến bạn, theo dõi và lưu tác phẩm yêu thích.
        </p>
        <div className="mt-6">
          <StudioProfileForm profile={null} suggestedName={user.name ?? undefined} />
        </div>
        <p className="mt-6 text-center text-sm text-stone-500">
          Chỉ muốn xem tác phẩm? <Link href="/kham-pha" className="font-semibold text-rose-600">Khám phá</Link> ·{" "}
          <Link href="/quan-ly/studio/da-luu" className="font-semibold text-rose-600">Tác phẩm đã lưu</Link>
        </p>
      </div>
    );
  }

  const creator = isCreatorRole(profile.role);
  const tab = creator && sp.tab === "ho-so" ? "ho-so" : "album";
  // Yêu cầu đặt lịch khách gửi, chờ trả lời
  const requests = creator ? await db.studioBooking.count({ where: { profileId: profile.id, status: "REQUEST" } }) : 0;
  const avatar = studioProfileImageUrl(profile.id, "avatar", profile.avatarKey);

  return (
    <>
      <div className="card flex flex-wrap items-center gap-4">
        <div className="grid h-16 w-16 shrink-0 place-content-center overflow-hidden rounded-full bg-gradient-to-br from-rose-100 to-orange-100 text-2xl ring-2 ring-white shadow">
          {avatar ? <img src={avatar} alt="" className="h-full w-full object-cover" /> : <span aria-hidden><Icon name={ROLE_ICON[profile.role]} /></span>}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-rose-600">Creator Studio</p>
          <h1 className="truncate text-2xl font-bold">{profile.displayName}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <span className={`rounded-full px-2.5 py-0.5 font-semibold ${ROLE_CHIP[profile.role]}`}>
              <Icon name={ROLE_ICON[profile.role]} /> {ROLE_LABEL[profile.role]}
            </span>
            <span className={`rounded-full px-2.5 py-0.5 font-semibold ${profile.isPublic ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"}`}>
              {profile.isPublic ? "Đang công khai" : "Đang ẩn"}
            </span>
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Link href="/quan-ly/studio/da-luu" className="btn-secondary">
            <Icon name="bookmark" /> Đã lưu
          </Link>
          <Link href={`/studio/${profile.username}`} className="btn-secondary">
            Xem trang của bạn →
          </Link>
        </div>
      </div>

      <Checklist profile={profile} />

      {creator && <WeekStats profileId={profile.id} />}

      {creator ? (
        <>
          <nav className="mt-6 flex gap-1 rounded-2xl bg-stone-100 p-1 sm:inline-flex" aria-label="Quản lý Studio">
            {TABS.map((t) => (
              <Link
                key={t.key}
                href={t.key === "album" ? "/quan-ly/studio" : `/quan-ly/studio?tab=${t.key}`}
                aria-current={tab === t.key ? "page" : undefined}
                className={`flex-1 rounded-xl px-5 py-2 text-center text-sm font-semibold transition sm:flex-none ${
                  tab === t.key ? "bg-white text-rose-600 shadow-sm" : "text-stone-600 hover:text-stone-900"
                }`}
              >
                {t.label}
              </Link>
            ))}
            <Link
              href="/quan-ly/studio/lich"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl px-5 py-2 text-center text-sm font-semibold text-stone-600 transition hover:text-stone-900 sm:flex-none"
            >
              <Icon name="calendar" /> Lịch
              {requests > 0 && <span className="rounded-full bg-amber-500 px-1.5 text-xs font-bold text-white">{requests}</span>}
            </Link>
          </nav>
          <div className="mt-6">{tab === "album" ? <AlbumTab profile={profile} /> : <ProfileTab profile={profile} />}</div>
        </>
      ) : (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_300px]">
          <ProfileTab profile={profile} />
          <aside className="card space-y-3 lg:sticky lg:top-24">
            <h2 className="font-bold">Tìm thợ ở đâu?</h2>
            <Link href="/kham-pha" className="block rounded-xl bg-rose-50 p-3 text-sm hover:bg-rose-100">
              <b className="text-rose-700"><Icon name="search" /> Khám phá</b>
              <span className="block text-xs text-stone-600">Xem tác phẩm, lọc theo chuyên môn, theo dõi Studio bạn thích.</span>
            </Link>
            <Link href="/cong-dong" className="block rounded-xl bg-orange-50 p-3 text-sm hover:bg-orange-100">
              <b className="text-orange-700"><Icon name="comment" /> Cộng đồng</b>
              <span className="block text-xs text-stone-600">Đăng bài “Bàn luận” để hỏi giá, xin gợi ý thợ.</span>
            </Link>
            <Link href="/quan-ly/studio/da-luu" className="block rounded-xl bg-sky-50 p-3 text-sm hover:bg-sky-100">
              <b className="text-sky-700"><Icon name="bookmark" /> Đã lưu</b>
              <span className="block text-xs text-stone-600">Ảnh và tranh bạn đã lưu để gửi thợ làm mẫu.</span>
            </Link>
          </aside>
        </div>
      )}
    </>
  );
}
