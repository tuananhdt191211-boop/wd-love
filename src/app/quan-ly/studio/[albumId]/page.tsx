/* eslint-disable @next/next/no-img-element -- ảnh Studio phát qua route có kiểm tra quyền, đã đổi cỡ sẵn */
import Link from "next/link";
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { deleteStudioAlbum, deleteStudioMedia } from "@/app/actions/studio";
import { AlbumSettingsForm } from "@/components/studio/StudioForms";
import { StudioUploader } from "@/components/studio/StudioUploader";
import { paymentAccount } from "@/lib/payments";
import { getMyAlbumPicks, getMyStudioAlbum } from "@/lib/studio-dal";
import { CopyButton } from "@/templates/CopyButton";
import { siteUrl } from "@/lib/site";
import { formatBytes, studioMediaUrl } from "@/lib/studio-tags";

export const metadata = { title: "Quản lý album Studio" };

export default async function StudioAlbumAdminPage({ params }: PageProps<"/quan-ly/studio/[albumId]">) {
  const { albumId } = await params;
  const album = await getMyStudioAlbum(albumId);
  if (!album) notFound();
  const [guests, account, paidOrders] = await Promise.all([
    getMyAlbumPicks(album.id),
    paymentAccount(),
    db.studioOrder.aggregate({ where: { albumId: album.id, status: "PAID" }, _count: { _all: true }, _sum: { amount: true } }),
  ]);

  const path = `/studio/${album.profile.username}/${album.slug}`;
  const usedBytes = album.items.reduce((n, m) => n + m.sizeBytes, 0);

  return (
    <>
      <Link href="/quan-ly/studio" className="text-sm font-semibold text-stone-500 hover:text-stone-900">
        ← Creator Studio
      </Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{album.title}</h1>
          <p className="mt-1 text-sm text-stone-500">
            {album.items.length} ảnh · {formatBytes(usedBytes)}
          </p>
        </div>
        <Link href={path} className="btn-secondary">
          Xem album →
        </Link>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <section className="card space-y-4">
          <h2 className="text-lg font-bold">Quyền xem &amp; trả ảnh</h2>
          <label className="block">
            <span className="field-label">Link gửi khách</span>
            <input readOnly value={`${siteUrl()}${path}`} className="field-input font-mono text-xs" />
          </label>
          <AlbumSettingsForm
            album={{
              id: album.id,
              visibility: album.visibility,
              hasPasscode: !!album.passcodeHash,
              watermarkPreview: album.watermarkPreview,
              allowDownload: album.allowDownload,
              allowProofing: album.allowProofing,
              unlockPriceVnd: album.unlockPriceVnd,
            }}
            paymentReady={!!account}
          />
          {paidOrders._count._all > 0 && (
            <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {paidOrders._count._all} lượt mua mở khóa · {(paidOrders._sum.amount ?? 0).toLocaleString("vi-VN")}đ
            </p>
          )}
        </section>
        <StudioUploader albumId={album.id} role={album.profile.role} />
      </div>

      {(album.allowProofing || guests.length > 0) && (
        <section className="mt-10">
          <h2 className="text-xl font-bold">Ảnh khách đã chọn</h2>
          {guests.length === 0 ? (
            <p className="card mt-4 text-center text-sm text-stone-500">Chưa có khách nào chọn ảnh. Gửi link album cho khách để họ bấm ✓ chọn ảnh.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {guests.map((g, gi) => {
                const names = g.picks.map((p) => p.media.fileName ?? p.media.id);
                const withNotes = g.picks
                  .map((p) => `${p.media.fileName ?? p.media.id}${p.note ? ` - ${p.note}` : ""}`)
                  .join("\n");
                return (
                  <div key={g.visitorId} className="card">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">
                        {g.guestName ?? `Khách ${gi + 1}`} · {g.picks.length} ảnh
                        <span className="ml-2 text-xs font-normal text-stone-500">cập nhật {g.updatedAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</span>
                      </p>
                      <div className="flex gap-2">
                        <CopyButton text={names.join(", ")} label="Copy tên file" className="!mt-0 text-stone-600" />
                        <CopyButton text={withNotes} label="Copy kèm ghi chú" className="!mt-0 text-stone-600" />
                      </div>
                    </div>
                    <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-8">
                      {g.picks.map((p) => (
                        <li key={p.media.id} title={p.note ?? undefined}>
                          <img src={studioMediaUrl(p.media.id)} alt="" loading="lazy" className="aspect-square w-full rounded-lg object-cover" />
                          <p className="mt-1 truncate text-[11px] text-stone-600">{p.media.fileName ?? p.media.id}</p>
                          {p.note && <p className="line-clamp-2 text-[11px] text-amber-800">✎ {p.note}</p>}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-bold">Ảnh trong album</h2>
        {album.items.length > 0 ? (
          <div className="mt-4 columns-2 gap-3 sm:columns-3 lg:columns-4">
            {album.items.map((m) => (
              <figure key={m.id} className="group relative mb-3 break-inside-avoid overflow-hidden rounded-2xl bg-stone-200 shadow-sm">
                <img
                  src={studioMediaUrl(m.id)}
                  alt={m.caption ?? ""}
                  width={m.width}
                  height={m.height}
                  loading="lazy"
                  className="block h-auto w-full"
                  style={{ aspectRatio: `${m.width} / ${m.height}` }}
                />
                <figcaption className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent px-2.5 pb-2 pt-8 text-[11px] font-semibold text-white">
                  <span className="flex gap-1.5">
                    <span>♥ {m.likeCount}</span>
                    {m.originalKey && <span title="Có bản gốc">· Gốc</span>}
                    {!m.showOnFeed && <span title="Không hiện trên Khám phá">· Ẩn feed</span>}
                  </span>
                  <form action={deleteStudioMedia.bind(null, m.id)}>
                    <button className="rounded-full bg-black/40 px-2.5 py-1 backdrop-blur transition hover:bg-red-600" aria-label="Xóa ảnh">
                      Xóa
                    </button>
                  </form>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="card mt-4 text-center text-sm text-stone-500">Album chưa có ảnh. Tải ảnh lên ở khung phía trên.</p>
        )}
      </section>

      <details className="mt-12 rounded-2xl border border-red-200 bg-red-50/40 p-4 text-sm">
        <summary className="cursor-pointer font-semibold text-red-700">Xóa album này</summary>
        <p className="mt-2 text-stone-600">Toàn bộ {album.items.length} ảnh (cả bản gốc) sẽ bị xóa vĩnh viễn, link gửi khách không còn mở được.</p>
        <form action={deleteStudioAlbum.bind(null, album.id)} className="mt-3">
          <button className="rounded-full bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700">Xóa vĩnh viễn</button>
        </form>
      </details>
    </>
  );
}
