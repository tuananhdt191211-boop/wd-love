import type { Metadata } from "next";
import Link from "next/link";
import { PLANS, formatVnd } from "@/lib/plans";
import { SITE_NAME } from "@/lib/site";
import { LAYOUT_LABEL, OPENING_LABEL, TEMPLATES, type Template } from "@/templates";
import { TemplateThumb } from "@/templates/TemplateThumb";

export const metadata: Metadata = {
  title: "Mẫu thiệp cưới",
  description: "Các mẫu thiệp cưới online có phong bì mở, nhạc nền, album ảnh và hiệu ứng chuyển động.",
};

export default function TemplatesPage() {
  const free = TEMPLATES.filter((t) => !t.premium);
  const premium = TEMPLATES.filter((t) => t.premium);
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <Link href="/" className="text-sm font-semibold text-brand">
        ← {SITE_NAME}
      </Link>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">Mẫu thiệp cưới</h1>
      <p className="mt-2 max-w-2xl text-stone-600">
        Mỗi mẫu có màn mở đầu riêng (phong bì, kéo rèm, lật bìa sách, máy chiếu phim), chữ hiện từng nét, album
        ảnh và hiệu ứng riêng. Bấm vào một mẫu để xem thử như khách của bạn sẽ thấy.
      </p>

      <Group title="Miễn phí" templates={free} />
      <Group
        title={`Premium · ${formatVnd(PLANS.PREMIUM.price)} một lần cho mỗi đám cưới`}
        templates={premium}
      />
    </main>
  );
}

function Group({ title, templates }: { title: string; templates: Template[] }) {
  return (
    <section className="mt-10">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
        {templates.map((t) => (
          <li key={t.id}>
            <Link href={`/mau-thiep/${t.id}`} className="group block">
              <div className="relative overflow-hidden rounded-2xl shadow-sm ring-1 ring-stone-200 transition group-hover:-translate-y-1 group-hover:shadow-lg">
                <TemplateThumb template={t} />
                {t.premium && (
                  <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                    ★ Premium
                  </span>
                )}
              </div>
              <p className="mt-2 font-semibold">{t.name}</p>
              <p className="text-xs text-stone-500">
                {LAYOUT_LABEL[t.layout]} · {OPENING_LABEL[t.opening]}
              </p>
              <p className="text-xs text-stone-500">{t.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
