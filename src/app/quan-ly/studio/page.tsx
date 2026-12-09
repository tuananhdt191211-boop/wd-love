/* eslint-disable @next/next/no-img-element -- ảnh Studio phát qua route có kiểm tra quyền, đã đổi cỡ sẵn */
import Link from "next/link";
import { ProfileImages } from "@/components/studio/ProfileImages";
import { CreateAlbumForm, StudioProfileForm } from "@/components/studio/StudioForms";
import { requireUser } from "@/lib/dal";
import { getMyStudioProfile } from "@/lib/studio-dal";
import { ROLE_LABEL, STUDIO_LIMITS, formatBytes, studioMediaUrl, studioProfileImageUrl } from "@/lib/studio-tags";

export const metadata = { title: "Creator Studio" };

const VIS_BADGE = {
  PUBLIC: ["🌐 Công khai", "bg-emerald-50 text-emerald-800"],
  PASSCODE: ["🔑 Khóa PIN", "bg-amber-50 text-amber-800"],
  PRIVATE: ["🔒 Riêng tư", "bg-stone-100 text-stone-600"],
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

export default async function StudioDashboardPage() {
  const [user, profile] = await Promise.all([requireUser(), getMyStudioProfile()]);

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-rose-600">Creator Studio</p>
        <h1 className="mt-2 text-3xl font-bold">Mở Studio của bạn</h1>
        <p className="mt-2 text-stone-600">
          Dành cho nhiếp ảnh gia và họa sĩ: trang cá nhân để khoe tác phẩm trên Khám phá, album khóa PIN để trả ảnh cho khách, watermark logo
          và cho tải bản gốc. Miễn phí, {formatBytes(STUDIO_LIMITS.MAX_STORAGE_BYTES)} dung lượng.
        </p>
        <div className="card mt-8">
          <StudioProfileForm profile={null} suggestedName={user.name ?? undefined} />
        </div>
        <p className="mt-6 text-center text-sm text-stone-500">
          Chỉ muốn xem tác phẩm? <Link href="/kham-pha" className="font-semibold text-rose-600">Khám phá</Link> ·{" "}
          <Link href="/quan-ly/studio/da-luu" className="font-semibold text-rose-600">Tác phẩm đã lưu</Link>
        </p>
      </div>
    );
  }

  const photoCount = profile.albums.reduce((n, a) => n + a._count.items, 0);
  const usedPct = Math.min(100, (Number(profile.storageBytes) / Number(STUDIO_LIMITS.MAX_STORAGE_BYTES)) * 100);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-rose-600">Creator Studio · {ROLE_LABEL[profile.role]}</p>
          <h1 className="mt-1 text-2xl font-bold">{profile.displayName}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/quan-ly/studio/da-luu" className="btn-secondary">
            🔖 Đã lưu
          </Link>
          <Link href={`/studio/${profile.username}`} className="btn-secondary">
            Xem trang /studio/{profile.username} →
          </Link>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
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

      <section className="card mt-6">
        <h2 className="text-lg font-bold">Ảnh hồ sơ &amp; watermark</h2>
        <div className="mt-4">
          <ProfileImages
            avatarUrl={studioProfileImageUrl(profile.id, "avatar", profile.avatarKey)}
            coverUrl={studioProfileImageUrl(profile.id, "cover", profile.coverKey)}
            watermarkUrl={studioProfileImageUrl(profile.id, "watermark", profile.watermarkKey)}
          />
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold">Album của bạn</h2>
        {profile.albums.length > 0 ? (
          <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {profile.albums.map((a) => {
              const [label, cls] = VIS_BADGE[a.visibility];
              const cover = a.items[0]?.id;
              return (
                <li key={a.id}>
                  <Link href={`/quan-ly/studio/${a.id}`} className="group block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-stone-200/70 transition hover:shadow-md">
                    <div className="aspect-[4/3] bg-gradient-to-br from-[#f3e6e9] to-[#e9dccf]">
                      {cover ? (
                        <img src={studioMediaUrl(cover)} alt="" loading="lazy" className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full items-center justify-center text-3xl opacity-60" aria-hidden>
                          🖼️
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
          <p className="card mt-4 text-center text-sm text-stone-500">Chưa có album nào. Tạo album đầu tiên ở bên dưới.</p>
        )}
      </section>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="text-lg font-bold">Tạo album mới</h2>
          <div className="mt-4">
            <CreateAlbumForm />
          </div>
        </section>
        <section className="card">
          <h2 className="text-lg font-bold">Hồ sơ Studio</h2>
          <div className="mt-4">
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
        </section>
      </div>
    </>
  );
}
