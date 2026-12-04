import { deleteLibraryTrack } from "@/app/actions/admin";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/media";
import { ActionButton } from "../ActionButton";
import { LibraryUpload, TrackEditor } from "./LibraryForms";

export const metadata = { title: "Kho nhạc" };

export default async function MusicLibraryPage() {
  await requireAdmin();
  const tracks = await db.track.findMany({
    where: { weddingId: null },
    orderBy: [{ category: "asc" }, { title: "asc" }],
    select: { id: true, title: true, artist: true, category: true, storageKey: true, sizeBytes: true, _count: { select: { playlists: true } } },
  });
  const categories = [...new Set(tracks.map((t) => t.category).filter((c): c is string => !!c))];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Kho nhạc</h1>
      <p className="max-w-2xl text-sm text-stone-600">
        Bài trong kho hiện ở bước <b>Nhạc</b> của form thiệp để mọi người nghe thử và chọn cho Trạm phát nhạc. Chỉ đưa vào kho
        những bài có giấy phép sử dụng (nhạc miễn phí bản quyền, nhạc đã mua quyền…): thiệp là trang công khai.
      </p>

      <LibraryUpload categories={categories} />

      {tracks.length === 0 ? (
        <p className="rounded-2xl bg-white p-10 text-center text-stone-500">Kho nhạc còn trống.</p>
      ) : (
        <ul className="divide-y divide-stone-100 rounded-2xl bg-white shadow-sm">
          {tracks.map((t) => (
            <li key={t.id} className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
              <audio src={mediaUrl(t.storageKey)} controls preload="none" className="h-9 w-full shrink-0 lg:w-64" />
              <TrackEditor id={t.id} title={t.title} artist={t.artist ?? ""} category={t.category ?? ""} categories={categories} />
              <div className="flex shrink-0 items-center gap-3 text-xs text-stone-500">
                <span>{(t.sizeBytes / 1024 / 1024).toFixed(1)}MB</span>
                <span title="Số thiệp đang dùng bài này">💌 {t._count.playlists}</span>
                <ActionButton
                  tone="danger"
                  confirm={
                    t._count.playlists > 0
                      ? `Bài đang được ${t._count.playlists} thiệp dùng. Xóa sẽ gỡ bài khỏi các thiệp đó. Tiếp tục?`
                      : "Xóa bài này khỏi kho?"
                  }
                  action={deleteLibraryTrack.bind(null, t.id)}
                >
                  Xóa
                </ActionButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
