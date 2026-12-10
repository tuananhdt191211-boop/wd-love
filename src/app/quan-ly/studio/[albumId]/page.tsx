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
import { activeDomainOf, customAlbumUrl } from "@/lib/custom-domain";
import { driveConfig } from "@/lib/google-drive";
import { siteUrl } from "@/lib/site";
import { formatBytes, studioMediaUrl } from "@/lib/studio-tags";
import QRCode from "qrcode";
import { fileLines, lightroomFilter, pickTagLabel, retouchList } from "@/lib/proofing";
import { PickGuestActions } from "./PickActions";
import { VideoManager } from "./VideoManager";
import { HideButton, QualityCheck } from "./QualityCheck";
import { QC_LABEL, type QcFlag } from "@/lib/photo-qc";
import { Icon } from "@/components/MenuIcon";

export const metadata = { title: "Quản lý album Studio" };

export default async function StudioAlbumAdminPage({ params }: PageProps<"/quan-ly/studio/[albumId]">) {
  const { albumId } = await params;
  const album = await getMyStudioAlbum(albumId);
  if (!album) notFound();
  const [guests, account, paidOrders, videos, ownHost, drive] = await Promise.all([
    getMyAlbumPicks(album.id),
    paymentAccount(),
    db.studioOrder.aggregate({ where: { albumId: album.id, status: "PAID" }, _count: { _all: true }, _sum: { amount: true } }),
    db.studioAlbumVideo.findMany({ where: { albumId: album.id }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true, provider: true, title: true, url: true } }),
    activeDomainOf(album.profileId),
    driveConfig(),
  ]);

  const path = `/studio/${album.profile.username}/${album.slug}`;
  // Có tên miền riêng đã xác minh thì gửi khách link trên tên miền đó
  const link = ownHost ? customAlbumUrl(ownHost, album.profile.username, album.slug) : `${siteUrl()}${path}`;
  const qrPng = await QRCode.toDataURL(link, { margin: 2, width: 720, errorCorrectionLevel: "M" });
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
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <label className="block">
                <span className="field-label">Link gửi khách</span>
                <input readOnly value={link} className="field-input font-mono text-xs" />
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                <CopyButton text={link} label="Chép link" className="!mt-0 text-stone-600" />
                <a href={qrPng} download={`qr-${album.slug}.png`} className="rounded-full border border-current px-4 py-1.5 text-xs text-stone-600 transition hover:opacity-70">
                  <Icon name="download" /> Tải mã QR
                </a>
              </div>
              <p className="mt-2 text-xs text-stone-500">In mã QR lên thiệp cảm ơn, bàn tiệc hay gửi kèm tin nhắn: khách quét là mở album.</p>
            </div>
            <img src={qrPng} alt="Mã QR mở album" width={112} height={112} className="h-28 w-28 shrink-0 rounded-xl ring-1 ring-stone-200" />
          </div>
          <AlbumSettingsForm
            album={{
              id: album.id,
              visibility: album.visibility,
              hasPasscode: !!album.passcodeHash,
              watermarkPreview: album.watermarkPreview,
              allowDownload: album.allowDownload,
              allowProofing: album.allowProofing,
              pickLimit: album.pickLimit,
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
        <StudioUploader albumId={album.id} role={album.profile.role} drive={{ link: drive.link, picker: drive.picker }} />
      </div>

      <VideoManager albumId={album.id} videos={videos} />

      {(album.allowProofing || guests.length > 0) && (
        <section id="anh-khach-chon" className="mt-10 scroll-mt-24">
          <h2 className="text-xl font-bold">Ảnh khách đã chọn</h2>
          {guests.length === 0 ? (
            <p className="card mt-4 text-center text-sm text-stone-500">Chưa có khách nào chọn ảnh. Gửi link album cho khách để họ bấm ✓ chọn ảnh.</p>
          ) : (
            <div className="mt-4 space-y-4">
              {guests.map((g, gi) => {
                const name = g.guestName ?? `Khách ${gi + 1}`;
                const rows = g.picks.map((p) => ({ fileName: p.media.fileName, fallback: p.media.id, note: p.note, tags: p.tags }));
                const requests = g.picks.filter((p) => p.note || p.tags.length).length;
                return (
                  <div key={g.visitorId} className="card">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">
                          {name} · {g.picks.length}
                          {album.pickLimit ? `/${album.pickLimit}` : ""} ảnh
                          {requests > 0 && <span className="font-normal text-amber-700"> · {requests} ảnh có yêu cầu chỉnh</span>}
                        </p>
                        <p className="mt-0.5 text-xs">
                          {g.submittedAt ? (
                            <span className="font-semibold text-emerald-700">
                              ✓ Đã chốt lúc {g.submittedAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })} · khách không sửa được nữa
                            </span>
                          ) : (
                            <span className="text-amber-700">Đang chọn, chưa bấm gửi · cập nhật {g.updatedAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</span>
                          )}
                        </p>
                      </div>
                      <PickGuestActions albumId={album.id} visitorId={g.visitorId} submitted={!!g.submittedAt} name={name} />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <CopyButton text={lightroomFilter(rows)} label="Chép cho Lightroom / Capture One" className="!mt-0 text-stone-700" />
                      <CopyButton text={fileLines(rows)} label="Chép mỗi dòng 1 file" className="!mt-0 text-stone-600" />
                      <CopyButton text={retouchList(rows)} label="Chép kèm yêu cầu chỉnh" className="!mt-0 text-stone-600" />
                    </div>
                    <details className="mt-2 text-xs text-stone-500">
                      <summary className="cursor-pointer">Lọc ảnh khách chọn trong Lightroom thế nào?</summary>
                      <p className="mt-1">
                        Bấm “Chép cho Lightroom”, mở Library, nhấn <b>\</b> để hiện Library Filter › Text › <b>Filename</b> › <b>Contains</b>, dán vào ô tìm. Tên đã bỏ
                        đuôi nên khớp cả file RAW (CR3, NEF, ARW) lẫn JPG. Capture One: Filter › File Name, dán tương tự.
                      </p>
                    </details>
                    <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-8">
                      {g.picks.map((p) => (
                        <li key={p.media.id} title={p.note ?? undefined}>
                          <img src={studioMediaUrl(p.media.id)} alt="" loading="lazy" className="aspect-square w-full rounded-lg object-cover" />
                          <p className="mt-1 truncate text-[11px] text-stone-600">{p.media.fileName ?? p.media.id}</p>
                          {p.tags.length > 0 && <p className="line-clamp-2 text-[11px] font-semibold text-amber-800">{p.tags.map(pickTagLabel).join(" · ")}</p>}
                          {p.note && <p className="line-clamp-2 text-[11px] text-amber-800"><Icon name="edit" /> {p.note}</p>}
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

      {album.items.length > 0 && (
        <QualityCheck albumId={album.id} items={album.items.map((m) => ({ id: m.id, fileName: m.fileName, hidden: !!m.hiddenAt, qcFlags: m.qcFlags }))} />
      )}

      <section className="mt-10">
        <h2 className="text-xl font-bold">
          Ảnh trong album
          {album.items.some((m) => m.hiddenAt) && (
            <span className="ml-2 text-sm font-normal text-stone-500">· {album.items.filter((m) => m.hiddenAt).length} ảnh đang ẩn khỏi khách</span>
          )}
        </h2>
        {album.items.length > 0 ? (
          <div className="mt-4 columns-2 gap-3 sm:columns-3 lg:columns-4">
            {album.items.map((m) => (
              <figure key={m.id} className={`group relative mb-3 break-inside-avoid overflow-hidden rounded-2xl bg-stone-200 shadow-sm ${m.hiddenAt ? "opacity-50" : ""}`}>
                <img
                  src={studioMediaUrl(m.id)}
                  alt={m.caption ?? ""}
                  width={m.width}
                  height={m.height}
                  loading="lazy"
                  className="block h-auto w-full"
                  style={{ aspectRatio: `${m.width} / ${m.height}` }}
                />
                {(m.hiddenAt || m.qcFlags.length > 0) && (
                  <span className="absolute left-2 top-2 flex flex-wrap gap-1 text-[10px] font-semibold">
                    {m.hiddenAt && <span className="rounded-full bg-stone-900/80 px-2 py-0.5 text-white">Đã ẩn</span>}
                    {m.qcFlags.map((f) => (
                      <span key={f} className="rounded-full bg-red-600/90 px-2 py-0.5 text-white">
                        {QC_LABEL[f as QcFlag] ?? f}
                      </span>
                    ))}
                  </span>
                )}
                <figcaption className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent px-2.5 pb-2 pt-8 text-[11px] font-semibold text-white">
                  <span className="flex gap-1.5">
                    <span>♥ {m.likeCount}</span>
                    {m.originalKey && <span title="Có bản gốc">· Gốc</span>}
                    {!m.showOnFeed && <span title="Không hiện trên Khám phá">· Ẩn feed</span>}
                  </span>
                  <span className="flex gap-1">
                  <HideButton albumId={album.id} id={m.id} hidden={!!m.hiddenAt} />
                  <form action={deleteStudioMedia.bind(null, m.id)}>
                    <button className="rounded-full bg-black/40 px-2.5 py-1 backdrop-blur transition hover:bg-red-600" aria-label="Xóa ảnh">
                      Xóa
                    </button>
                  </form>
                  </span>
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
