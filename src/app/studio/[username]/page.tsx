/* eslint-disable @next/next/no-img-element -- ảnh Studio phát qua route có kiểm tra quyền, đã đổi cỡ sẵn */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SiteFooter, SiteHeader, display } from "@/components/site/Brand";
import { FollowButton } from "@/components/studio/FollowButton";
import { Avatar, type GalleryItem } from "@/components/studio/MasonryGallery";
import { IfOwner, LikedGallery, OwnerOnly, toMeta, zaloLink } from "@/components/studio/StudioServer";
import { getFollowState, getPrivateAlbumsForOwner } from "@/lib/studio-dal";
import { getPublicProfile } from "@/lib/studio-public";
import { ROLE_LABEL, STUDIO_SPECIALTIES, studioMediaUrl, studioProfileImageUrl } from "@/lib/studio-tags";

// Mỗi Studio có username riêng nên không prerender được; dữ liệu đã cache trong getPublicProfile.
export const instant = false;

type Profile = NonNullable<Awaited<ReturnType<typeof getPublicProfile>>>;

export async function generateMetadata({ params }: PageProps<"/studio/[username]">): Promise<Metadata> {
  const { username } = await params;
  const data = await getPublicProfile(username);
  if (!data) return {};
  const { profile } = data;
  // Hồ sơ đang ẩn: không để lộ tên qua thẻ <title> cho người ngoài
  if (!profile.isPublic) return { robots: { index: false, follow: false } };
  const title = `${profile.displayName} · ${ROLE_LABEL[profile.role]}`;
  const description = profile.bio ?? `Tác phẩm của ${profile.displayName} trên Creator Studio.`;
  return {
    title,
    description,
    openGraph: { title, description },
    robots: profile.role === "ARTIST" ? "index, follow, noai, noimageai" : undefined,
  };
}

const specialtyLabel = (v: string) => STUDIO_SPECIALTIES.find((s) => s.value === v)?.label ?? v;

async function Follow({ profile }: { profile: Profile["profile"] }) {
  const state = await getFollowState(profile.id);
  return (
    <FollowButton
      profileId={profile.id}
      username={profile.username}
      initialFollowing={state.following}
      initialCount={profile._count.followers}
      loggedIn={state.loggedIn}
      isOwner={state.isOwner}
    />
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="text-center sm:text-left">
      <p className={`${display.className} text-2xl tabular-nums text-[#f1dcaa]`}>{value.toLocaleString("vi-VN")}</p>
      <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">{label}</p>
    </div>
  );
}

function AlbumCard({ href, title, count, coverId, badge }: { href: string; title: string; count: number; coverId?: string; badge?: string }) {
  return (
    <Link href={href} className="ui-lift group block overflow-hidden rounded-2xl bg-white ring-1 ring-[#c9a96e]/15 transition hover:ring-[#c9a96e]/50">
      <div className="relative aspect-[4/3] bg-gradient-to-br from-[#2a1513] to-[#14100c]">
        {coverId ? (
          <img src={studioMediaUrl(coverId)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <span className="flex h-full items-center justify-center text-3xl opacity-60" aria-hidden>
            🖼️
          </span>
        )}
        {badge && <span className="absolute left-2 top-2 rounded-full bg-black/55 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur">{badge}</span>}
      </div>
      <div className="p-3">
        <p className="truncate font-semibold">{title}</p>
        <p className="text-xs text-stone-500">{count.toLocaleString("vi-VN")} ảnh</p>
      </div>
    </Link>
  );
}

/** Khu "Riêng tư & Trả khách": album PIN / riêng tư, chỉ chính chủ thấy */
async function PrivateAlbums({ profileId, userId, username }: { profileId: string; userId: string; username: string }) {
  const albums = await getPrivateAlbumsForOwner(profileId, userId);
  return (
    <section className="mt-12 rounded-3xl border border-dashed border-[#c2566f]/40 bg-[#fbeef1]/40 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">🔐 Riêng tư &amp; Trả khách</h2>
          <p className="text-sm text-stone-600">Chỉ bạn nhìn thấy mục này. Gửi link kèm mã PIN để khách xem album khóa.</p>
        </div>
        <Link href="/quan-ly/studio" className="btn-secondary px-4 py-1.5 text-sm">
          + Tạo album
        </Link>
      </div>
      {albums.length > 0 ? (
        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {albums.map((a) => (
            <AlbumCard
              key={a.id}
              href={`/studio/${username}/${a.slug}`}
              title={a.title}
              count={a._count.items}
              coverId={a.items[0]?.id}
              badge={a.visibility === "PASSCODE" ? "🔑 Khóa PIN" : "🔒 Riêng tư"}
            />
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm text-stone-500">Chưa có album riêng tư nào.</p>
      )}
    </section>
  );
}

function ProfileView({ data, tab }: { data: Profile; tab: "tac-pham" | "album" }) {
  const { profile, publicItems, workCount, totalLikes } = data;
  const items: GalleryItem[] = publicItems.map((m) => ({
    id: m.id,
    width: m.width,
    height: m.height,
    caption: m.caption,
    likeCount: m.likeCount,
    metadata: toMeta(m.metadata),
    album: { href: `/studio/${profile.username}/${m.album.slug}`, title: m.album.title },
  }));
  const coverUrl = studioProfileImageUrl(profile.id, "cover", profile.coverKey);
  const avatarUrl = studioProfileImageUrl(profile.id, "avatar", profile.avatarKey);
  const tabs = [
    ["tac-pham", "Tác phẩm", workCount],
    ["album", "Album công khai", profile.albums.length],
  ] as const;

  return (
    <>
      {/* Ảnh bìa nằm trong khung giữa trang, bo đủ 4 góc, mờ dần xuống nền ở mép dưới */}
      <div className="mx-auto w-full max-w-6xl px-3 pt-4 sm:px-5">
        <div className="st-cover relative h-44 overflow-hidden rounded-[1.75rem] bg-[#1a120e] ring-1 ring-[#c9a96e]/20 sm:h-72">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,#7a2232_0,transparent_50%),radial-gradient(circle_at_80%_70%,#c9a96e55_0,transparent_45%),linear-gradient(135deg,#2a1513,#0d0b09)]" />
          <div className="absolute inset-0 bg-[radial-gradient(rgba(241,220,170,0.14)_1px,transparent_1px)] [background-size:18px_18px]" />
          {coverUrl && <img src={coverUrl} alt="" className="st-cover-img absolute inset-0 h-full w-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d0b09]/85 via-[#0d0b09]/10 to-transparent" />
        </div>
      </div>

      {/* relative z-10: phần thông tin kéo lên đè mép ảnh bìa phải nằm trên ảnh bìa */}
      <section className="relative z-10 mx-auto -mt-16 w-full max-w-6xl px-5 sm:-mt-20 sm:px-10">
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-end">
          <span className="st-avatar shrink-0 rounded-full bg-gradient-to-br from-[#f1dcaa] via-[#c9a96e] to-[#7a5a2c] p-[3px] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.9)]">
            <span className="block rounded-full bg-[#0d0b09] p-1">
              <Avatar name={profile.displayName} url={avatarUrl} size={112} />
            </span>
          </span>
          <div className="min-w-0 flex-1 text-center sm:pb-2 sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h1 className={`${display.className} text-3xl font-semibold text-[#3f1a2a] sm:text-4xl`}>{profile.displayName}</h1>
              <span className="rounded-full border border-[#c9a96e]/40 bg-[#fbeef1] px-3 py-0.5 text-xs font-semibold text-[#8f3550]">
                {profile.role === "ARTIST" ? "🎨" : "📷"} {ROLE_LABEL[profile.role]}
              </span>
              {!profile.isPublic && <span className="rounded-full bg-stone-800 px-3 py-0.5 text-xs font-semibold text-white">Đang ẩn</span>}
            </div>
            <p className="text-sm text-stone-500">@{profile.username}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 sm:pb-2">
            <Suspense fallback={<span className="btn-secondary px-5 py-2 text-sm opacity-60">+ Theo dõi</span>}>
              <Follow profile={profile} />
            </Suspense>
            {profile.contactZalo && (
              <a href={zaloLink(profile.contactZalo)} target="_blank" rel="noopener noreferrer" className="btn-secondary px-5 py-2 text-sm">
                💬 Zalo
              </a>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_auto] sm:items-start">
          <div>
            {profile.bio && <p className="max-w-2xl whitespace-pre-line leading-relaxed text-stone-700">{profile.bio}</p>}
            {profile.specialties.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {profile.specialties.map((s) => (
                  <Link
                    key={s}
                    href={`/kham-pha?chuyen-mon=${s}`}
                    className="rounded-full border border-[#c9a96e]/25 bg-white/[0.03] px-3 py-1 text-xs font-semibold text-stone-600 transition hover:border-[#c9a96e]/60 hover:text-[#f1dcaa]"
                  >
                    #{specialtyLabel(s)}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="card flex justify-center gap-8 !rounded-2xl px-6 py-4">
            <Stat value={workCount} label="Tác phẩm" />
            <Stat value={profile._count.followers} label="Theo dõi" />
            <Stat value={totalLikes} label="Lượt thích" />
          </div>
        </div>

        <nav className="mt-10 flex gap-6 border-b border-stone-200 text-sm font-semibold" aria-label="Nội dung Studio">
          {tabs.map(([key, label, n]) => (
            <Link
              key={key}
              href={key === "tac-pham" ? `/studio/${profile.username}` : `/studio/${profile.username}?tab=album`}
              scroll={false}
              aria-current={tab === key ? "page" : undefined}
              className={`-mb-px border-b-2 pb-3 transition ${tab === key ? "border-[#c9a96e] text-[#f1dcaa]" : "border-transparent text-stone-500 hover:text-stone-900"}`}
            >
              {label} <span className="font-normal text-stone-400">{n}</span>
            </Link>
          ))}
        </nav>

        <div className="mt-6">
          {tab === "tac-pham" ? (
            <LikedGallery items={items} emptyText="Chưa có tác phẩm công khai nào." />
          ) : profile.albums.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {profile.albums.map((a) => (
                <AlbumCard key={a.id} href={`/studio/${profile.username}/${a.slug}`} title={a.title} count={a._count.items} coverId={a.items[0]?.id} />
              ))}
            </div>
          ) : (
            <p className="rounded-3xl bg-white p-10 text-center text-sm text-stone-500 shadow-sm">Chưa có album công khai nào.</p>
          )}
        </div>

        <IfOwner userId={profile.userId}>
          <PrivateAlbums profileId={profile.id} userId={profile.userId} username={profile.username} />
        </IfOwner>
      </section>
    </>
  );
}

export default async function StudioProfilePage({ params, searchParams }: PageProps<"/studio/[username]">) {
  const [{ username }, sp] = await Promise.all([params, searchParams]);
  const data = await getPublicProfile(username);
  if (!data) notFound();
  const tab = sp.tab === "album" ? "album" : "tac-pham";
  const view = <ProfileView data={data} tab={tab} />;

  return (
    <div className="lx-theme relative isolate flex min-h-screen flex-col">
      <SiteHeader active="kham-pha" />
      <main className="flex-1 pb-16">{data.profile.isPublic ? view : <OwnerOnly userId={data.profile.userId}>{view}</OwnerOnly>}</main>
      <SiteFooter />
    </div>
  );
}
