import { playfair } from "@/templates/fonts";
import type { Metadata } from "next";
import Link from "next/link";
import { getMomentStats, getMoments, type MomentSort } from "@/lib/moments";
import { photoUrl } from "@/lib/media";
import { SITE_NAME } from "@/lib/site";
import { getTemplate } from "@/templates";
import { MomentCard } from "./MomentCard";

// Đọc ?sap= & ?trang= theo từng request; dữ liệu đã được cache trong getMoments
export const instant = false;

export const metadata: Metadata = {
  title: "Khoảnh khắc cưới",
  description: "Những khoảnh khắc cưới đẹp được các cặp đôi chia sẻ. Tìm cảm hứng cho đám cưới của bạn.",
};

export default async function MomentsPage({ searchParams }: PageProps<"/khoanh-khac">) {
  const sp = await searchParams;
  const sort: MomentSort = sp.sap === "noi-bat" ? "noi-bat" : "moi";
  const n = Number(Array.isArray(sp.trang) ? sp.trang[0] : sp.trang);
  const page = Number.isInteger(n) && n > 0 && n < 1000 ? n : 1;
  const [{ items, hasMore }, stats] = await Promise.all([getMoments(sort, page), getMomentStats()]);
  const link = (s: MomentSort, p = 1) => `/khoanh-khac?${new URLSearchParams({ ...(s !== "moi" && { sap: s }), ...(p > 1 && { trang: String(p) }) })}`;

  return (
    <div className="flex-1 bg-[#fbf8f4]">
      <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-[#fbf8f4]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Link href="/" prefetch={false} className="text-lg font-bold text-brand">
            {SITE_NAME}
          </Link>
          <nav className="flex items-center gap-5 text-sm font-semibold text-stone-600">
            <Link href="/mau-thiep" className="hidden hover:text-stone-900 sm:inline">
              Mẫu thiệp
            </Link>
            <Link href="/dang-ky" className="btn-primary px-4 py-1.5 text-sm">
              Tạo thiệp
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-6 pt-12 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-brand">Cộng đồng {SITE_NAME}</p>
        <h1 className={`${playfair.className} mt-3 text-4xl font-bold sm:text-5xl`}>Khoảnh khắc cưới</h1>
        <p className="mx-auto mt-3 max-w-xl text-stone-600">
          Những bức ảnh cưới đẹp được chính các cặp đôi chia sẻ. Thả tim khoảnh khắc bạn thích và tìm cảm hứng cho ngày trọng
          đại của mình.
        </p>
        {stats.photos > 0 && (
          <p className="mt-4 text-sm text-stone-500">
            {stats.photos.toLocaleString("vi-VN")} khoảnh khắc · {stats.couples.toLocaleString("vi-VN")} cặp đôi
          </p>
        )}
        <div className="mt-6 inline-flex rounded-full bg-white p-1 text-sm shadow-sm ring-1 ring-stone-200">
          {(
            [
              ["moi", "Mới nhất"],
              ["noi-bat", "Nổi bật"],
            ] as const
          ).map(([s, label]) => (
            <Link
              key={s}
              href={link(s)}
              className={`rounded-full px-5 py-1.5 font-semibold transition ${sort === s ? "bg-brand text-white" : "text-stone-600 hover:text-stone-900"}`}
            >
              {label}
            </Link>
          ))}
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-3 pb-16 sm:px-5">
        {items.length > 0 ? (
          <div className="columns-2 gap-3 sm:columns-3 lg:columns-4">
            {items.map((m) => {
              const t = getTemplate(m.wedding.templateId);
              return (
                <MomentCard
                  key={m.id}
                  id={m.id}
                  sm={photoUrl(m.storageKey, "sm")}
                  lg={photoUrl(m.storageKey, "lg")}
                  width={m.width}
                  height={m.height}
                  likes={m.likeCount}
                  couple={`${m.wedding.groomName} & ${m.wedding.brideName}`}
                  templateId={t.id}
                  templateName={t.name}
                />
              );
            })}
          </div>
        ) : (
          <div className="mx-auto max-w-md rounded-3xl bg-white p-10 text-center shadow-sm">
            <p className="text-4xl">📸</p>
            <p className="mt-3 font-semibold">{page > 1 ? "Hết ảnh rồi" : "Chưa có khoảnh khắc nào"}</p>
            <p className="mt-1 text-sm text-stone-600">
              Tạo thiệp, tải ảnh cưới lên và bấm “🌐 Chia sẻ” để khoảnh khắc của hai bạn xuất hiện ở đây.
            </p>
            <Link href="/dang-ky" className="btn-primary mt-5">
              Tạo thiệp miễn phí
            </Link>
          </div>
        )}

        {(page > 1 || hasMore) && (
          <div className="mt-10 flex justify-center gap-3">
            {page > 1 && (
              <Link href={link(sort, page - 1)} className="btn-secondary">
                ← Trang trước
              </Link>
            )}
            {hasMore && (
              <Link href={link(sort, page + 1)} className="btn-secondary">
                Xem thêm →
              </Link>
            )}
          </div>
        )}

        <section className="mt-16 rounded-3xl bg-white p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold">Chia sẻ khoảnh khắc của hai bạn</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-stone-600">
            Ảnh chỉ xuất hiện khi chính cặp đôi chọn chia sẻ và được kiểm duyệt. Bạn có thể gỡ ảnh bất cứ lúc nào trong trang quản lý
            thiệp.
          </p>
          <Link href="/dang-ky" className="btn-primary mt-5">
            Bắt đầu ngay
          </Link>
        </section>
      </main>
    </div>
  );
}
