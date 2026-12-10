import Link from "next/link";
import QRCode from "qrcode";
import { deleteSongRequest, toggleSongPlayed } from "@/app/actions/music";
import { deleteWedding, toggleWishHidden, updateWedding } from "@/app/actions/wedding";
import {
  getMyWedding,
  getMyWeddingPhotos,
  getMyWeddingRsvps,
  getMyWeddingSongRequests,
  getMyWeddingWishes,
} from "@/lib/dal";
import { db } from "@/lib/db";
import { readExtraEvents } from "@/lib/events";
import { getLibraryTracks, getOwnTracks, getPlaylistIds } from "@/lib/music";
import { PLANS, formatVnd, nextPlanFor, upgradePrice, upgradesFrom } from "@/lib/plans";
import { siteUrl } from "@/lib/site";
import { weddingToForm } from "@/lib/wedding-form";
import { WeddingForm } from "../WeddingForm";
import { GuestLink } from "./GuestLink";
import { MediaManager } from "./MediaManager";
import { Icon } from "@/components/MenuIcon";

export const metadata = { title: "Sửa thiệp" };

const ATTENDANCE_LABEL = { ATTENDING: "Sẽ tham dự", DECLINED: "Không tham dự", MAYBE: "Chưa chắc" } as const;

export default async function EditWeddingPage({ params }: PageProps<"/quan-ly/[id]">) {
  const { id } = await params;
  const [wedding, rsvps, wishes, photos, songRequests, library] = await Promise.all([
    getMyWedding(id),
    getMyWeddingRsvps(id),
    getMyWeddingWishes(id),
    getMyWeddingPhotos(id),
    getMyWeddingSongRequests(id),
    getLibraryTracks(),
  ]);
  // Sau getMyWedding (đã kiểm tra quyền sở hữu)
  const [ownTracks, playlistIds, guestCount] = await Promise.all([
    getOwnTracks(wedding.id),
    getPlaylistIds(wedding.id),
    db.guest.count({ where: { weddingId: wedding.id } }),
  ]);
  const plan = PLANS[wedding.plan];
  const next = upgradesFrom(wedding.plan)[0] ?? null;
  const photoPlan = nextPlanFor(wedding.plan, "maxPhotos");
  const attending = rsvps.filter((r) => r.attendance === "ATTENDING");
  const totalGuests = attending.reduce((sum, r) => sum + r.guestCount, 0);
  const inviteUrl = `${siteUrl()}/thiep/${wedding.slug}`;
  const qrSvg = await QRCode.toString(inviteUrl, { type: "svg", margin: 1, width: 160 });
  // Bên nào có lễ riêng thì cho tạo link mời riêng cho khách bên đó
  const sides = (["groom", "bride"] as const).filter((s) =>
    [wedding.eventSide, ...readExtraEvents(wedding.extraEvents).map((e) => e.side)].includes(s),
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            {wedding.groomName} &amp; {wedding.brideName}
          </h1>
          <p className="mt-1 text-sm text-stone-500">Gói {plan.label}</p>
        </div>
        <Link href={`/thiep/${wedding.slug}`} target="_blank" className="btn-secondary">
          Xem thiệp ↗
        </Link>
      </div>

      <section className="card grid gap-6 sm:grid-cols-[1fr_auto]">
        <div>
          <h2 className="text-lg font-semibold">Gửi thiệp</h2>
          <p className="mb-4 mt-1 text-sm text-stone-500">
            Gửi link chung qua Zalo/Facebook, hoặc tạo link ghi riêng tên từng khách
            {sides.length > 0 ? " và link riêng cho khách nhà trai / nhà gái" : ""}.
          </p>
          <Link
            href={`/quan-ly/${wedding.id}/khach-moi`}
            className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-3 transition hover:bg-rose-50"
          >
            <span>
              <span className="block font-semibold text-stone-900"><Icon name="users" /> Danh sách khách mời{guestCount ? ` (${guestCount})` : ""}</span>
              <span className="block text-sm text-stone-600">
                Dán cả danh sách tên, gửi link riêng cho từng người, xem ai đã mở thiệp và ai sẽ đến.
              </span>
            </span>
            <span className="shrink-0 text-rose-600">→</span>
          </Link>
          <p className="mb-2 text-sm font-semibold text-stone-700">Hoặc tạo nhanh một link</p>
          <GuestLink baseUrl={inviteUrl} sides={sides} />
        </div>
        <div className="text-center">
          <div
            className="mx-auto w-40 [&_svg]:h-auto [&_svg]:w-full"
            // SVG do thư viện qrcode sinh từ link thiệp
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <p className="mt-2 text-xs text-stone-500">Mã QR để in lên thiệp giấy</p>
        </div>
      </section>

      {next && (
        <div className="card flex flex-wrap items-center justify-between gap-4 border-amber-200 bg-amber-50">
          <div>
            <p className="font-semibold">
              Nâng cấp {PLANS[next].label} chỉ {formatVnd(upgradePrice(wedding.plan, next))}
            </p>
            <p className="text-sm text-stone-600">
              {wedding.plan === "FREE"
                ? `Mở khóa mẫu Premium, hộp quà mừng QR, album ${PLANS.PREMIUM.maxPhotos} ảnh, slide chiếu tiệc cưới, bỏ dòng thương hiệu.`
                : `Album ${PLANS.VIP.maxPhotos.toLocaleString("vi-VN")} ảnh, ${PLANS.VIP.maxTracks} bài nhạc và hỗ trợ chỉnh thiệp 1-1.`}
            </p>
          </div>
          <Link href={`/quan-ly/${wedding.id}/nang-cap`} className="btn-primary">
            Nâng cấp
          </Link>
        </div>
      )}

      <section className="card">
        <h2 className="text-lg font-semibold">Ảnh cưới</h2>
        <p className="mb-6 mt-1 text-sm text-stone-500">
          Ảnh dùng cho ảnh bìa, phong bì và album trên thiệp. Ảnh được tự động nén để thiệp tải nhanh.
        </p>
        <MediaManager
          weddingId={wedding.id}
          photos={photos}
          maxPhotos={plan.maxPhotos}
          groomPhotoId={wedding.groomPhotoId}
          bridePhotoId={wedding.bridePhotoId}
          upgradeHint={
            photoPlan
              ? `Nâng cấp ${PLANS[photoPlan].label} ${formatVnd(upgradePrice(wedding.plan, photoPlan))} để tải tới ${PLANS[photoPlan].maxPhotos.toLocaleString("vi-VN")} ảnh.`
              : undefined
          }
        />
      </section>

      <section className="card">
        <h2 className="mb-6 text-lg font-semibold">Thông tin thiệp, nhạc &amp; quà mừng</h2>
        <WeddingForm
          action={updateWedding.bind(null, wedding.id)}
          plan={wedding.plan}
          submitLabel="Lưu thay đổi"
          defaults={weddingToForm(wedding, playlistIds)}
          weddingId={wedding.id}
          library={library}
          ownTracks={ownTracks}
          draftKey={`wedding-draft:${wedding.ownerId}:${wedding.id}`}
        />
      </section>

      <section className="card">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold"><Icon name="music" /> Yêu cầu bài hát ({songRequests.length})</h2>
          {songRequests.length > 0 && (
            <p className="text-sm text-stone-600">
              Chưa phát: <b>{songRequests.filter((r) => !r.played).length}</b>
            </p>
          )}
        </div>
        {!wedding.songRequests && (
          <p className="mb-3 text-sm text-stone-500">Đang tắt nhận yêu cầu (bật lại ở bước Nhạc trong form trên).</p>
        )}
        {songRequests.length === 0 ? (
          <p className="text-sm text-stone-500">Chưa có yêu cầu nào. Khách gửi ở mục Trạm phát nhạc trên thiệp.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {songRequests.map((r) => (
              <li key={r.id} className={`flex items-start justify-between gap-4 py-3 ${r.played ? "opacity-50" : ""}`}>
                <div className="min-w-0">
                  <p className="font-medium">
                    {r.played && "✓ "}
                    {r.song}
                  </p>
                  <p className="text-sm text-stone-600">
                    {r.name}
                    {r.message && <span className="text-stone-500"> · “{r.message}”</span>}
                  </p>
                </div>
                <div className="flex shrink-0 gap-3 text-sm">
                  <form action={toggleSongPlayed.bind(null, wedding.id, r.id)}>
                    <button className="text-stone-600 hover:text-stone-900">{r.played ? "Chưa phát" : "Đã phát"}</button>
                  </form>
                  <form action={deleteSongRequest.bind(null, wedding.id, r.id)}>
                    <button className="text-red-600 hover:underline">Xóa</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Khách xác nhận ({rsvps.length})</h2>
          <p className="text-sm text-stone-600">
            {attending.length} phản hồi sẽ tham dự · tổng <b>{totalGuests}</b> khách
          </p>
        </div>
        {rsvps.length === 0 ? (
          <p className="text-sm text-stone-500">Chưa có khách nào phản hồi.</p>
        ) : (
          <>
          {/* Điện thoại: mỗi khách một dòng thẻ, bảng 5 cột quá hẹp (chữ rớt từng từ) */}
          <ul className="divide-y divide-stone-100 text-sm sm:hidden">
            {rsvps.map((r) => (
              <li key={r.id} className="py-2.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 break-words font-medium">{r.name}</p>
                  <span className="shrink-0 text-xs font-semibold text-stone-600">
                    {ATTENDANCE_LABEL[r.attendance]} · {r.guestCount} người
                  </span>
                </div>
                {r.phone && <p className="text-xs text-stone-500">{r.phone}</p>}
                {r.note && <p className="mt-0.5 whitespace-pre-line break-words text-stone-600">{r.note}</p>}
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-sm">
              <thead className="text-stone-500">
                <tr>
                  <th className="py-2 pr-4">Tên</th>
                  <th className="py-2 pr-4">Trả lời</th>
                  <th className="py-2 pr-4">Số người</th>
                  <th className="py-2 pr-4">SĐT</th>
                  <th className="py-2">Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {rsvps.map((r) => (
                  <tr key={r.id} className="border-t border-stone-100">
                    <td className="py-2 pr-4 font-medium">{r.name}</td>
                    <td className="py-2 pr-4">{ATTENDANCE_LABEL[r.attendance]}</td>
                    <td className="py-2 pr-4">{r.guestCount}</td>
                    <td className="py-2 pr-4">{r.phone ?? "–"}</td>
                    <td className="py-2 text-stone-600">{r.note ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>

      <section className="card">
        <h2 className="mb-4 text-lg font-semibold">Sổ lưu bút ({wishes.length})</h2>
        {wishes.length === 0 ? (
          <p className="text-sm text-stone-500">Chưa có lời chúc nào.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {wishes.map((w) => (
              <li key={w.id} className={`flex items-start justify-between gap-4 py-3 ${w.hidden ? "opacity-50" : ""}`}>
                <div>
                  <p className="font-medium">{w.name}</p>
                  <p className="whitespace-pre-line text-sm text-stone-600">{w.message}</p>
                </div>
                <form action={toggleWishHidden.bind(null, wedding.id, w.id)}>
                  <button className="shrink-0 text-sm text-stone-500 hover:text-stone-900">
                    {w.hidden ? "Hiện lại" : "Ẩn"}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form action={deleteWedding.bind(null, wedding.id)} className="text-right">
        <button className="text-sm text-red-600 hover:underline">Xóa thiệp này</button>
      </form>
    </div>
  );
}
