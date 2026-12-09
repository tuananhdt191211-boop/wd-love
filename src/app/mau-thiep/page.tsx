import type { Metadata } from "next";
import Link from "next/link";
import { PLANS, formatVnd } from "@/lib/plans";
import { SITE_NAME } from "@/lib/site";
import { CATEGORY_LABEL, OPENING_LABEL, TEMPLATES, categoryOf, type Category, type Opening } from "@/templates";
import { TemplateThumb } from "@/templates/TemplateThumb";
import { TemplateFilters } from "./TemplateFilters";

export const metadata: Metadata = {
  title: "Mẫu thiệp cưới",
  description: `${TEMPLATES.length} mẫu thiệp cưới online: hoa tươi, tối giản, truyền thống, Hàn Quốc… với màn mở đầu, nhạc nền, album ảnh và hiệu ứng chuyển động.`,
};

function countBy<K extends string>(keyOf: (t: (typeof TEMPLATES)[number]) => K) {
  const m = new Map<K, number>();
  for (const t of TEMPLATES) m.set(keyOf(t), (m.get(keyOf(t)) ?? 0) + 1);
  return m;
}

export default function TemplatesPage() {
  const cats = countBy(categoryOf);
  const opens = countBy((t) => t.opening);
  const freeCount = TEMPLATES.filter((t) => !t.premium).length;

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <Link href="/" prefetch={false} className="text-sm font-semibold text-brand">
        ← {SITE_NAME}
      </Link>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Mẫu thiệp cưới</h1>
      <p className="mt-2 max-w-2xl text-stone-600">
        {TEMPLATES.length} mẫu với {Object.keys(OPENING_LABEL).length} kiểu màn mở đầu (phong bì, hoa nở, cuộn thư, quạt
        xòe, vé máy bay…), hoa tươi thật trang trí, chữ hiện từng nét và hiệu ứng riêng. {freeCount} mẫu miễn phí; các mẫu
        Premium mở khóa với {formatVnd(PLANS.PREMIUM.price)} một lần cho mỗi đám cưới. Bấm vào một mẫu để xem thử như
        khách của bạn sẽ thấy.
      </p>

      <TemplateFilters
        total={TEMPLATES.length}
        categories={(Object.keys(CATEGORY_LABEL) as Category[])
          .filter((c) => cats.has(c))
          .map((c) => ({ value: c, label: CATEGORY_LABEL[c], count: cats.get(c)! }))}
        openings={(Object.keys(OPENING_LABEL) as Opening[])
          .filter((o) => opens.has(o))
          .map((o) => ({ value: o, label: OPENING_LABEL[o], count: opens.get(o)! }))}
      />

      <ul className="tpl-grid mt-6 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
        {TEMPLATES.map((t) => (
          <li
            key={t.id}
            data-cat={categoryOf(t)}
            data-open={t.opening}
            data-plan={t.premium ? "premium" : "free"}
            // Thẻ ngoài màn hình không vẽ: font và ảnh của 210 mẫu chỉ tải khi khách cuộn tới
            className="[contain-intrinsic-size:auto_26rem] [content-visibility:auto]"
          >
            {/* Không prefetch: mỗi trang xem trước kéo theo ảnh lớn và font của mẫu đó */}
            <Link href={`/mau-thiep/${t.id}`} prefetch={false} className="group block">
              <div className="relative overflow-hidden rounded-2xl shadow-sm ring-1 ring-stone-200 transition group-hover:-translate-y-1 group-hover:shadow-lg">
                <TemplateThumb template={t} />
                <span
                  className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    t.premium ? "bg-white/90 text-amber-700" : "bg-emerald-600 text-white"
                  }`}
                >
                  {t.premium ? "★ Premium" : "Miễn phí"}
                </span>
              </div>
              <p className="mt-2 font-semibold">{t.name}</p>
              <p className="text-xs text-stone-500">
                {CATEGORY_LABEL[categoryOf(t)]} · {OPENING_LABEL[t.opening]}
              </p>
              <p className="line-clamp-2 text-xs text-stone-500">{t.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
