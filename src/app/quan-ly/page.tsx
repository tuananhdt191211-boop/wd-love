import Link from "next/link";
import { getMyWeddings } from "@/lib/dal";
import { formatWeddingDate } from "@/lib/dates";
import { PLANS } from "@/lib/plans";
import { getTemplate } from "@/templates";
import { Icon } from "@/components/MenuIcon";

export const metadata = { title: "Thiệp của tôi" };

export default async function DashboardPage() {
  const weddings = await getMyWeddings();

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Thiệp của tôi</h1>
        <Link href="/quan-ly/tao-moi" className="btn-primary">
          + Tạo thiệp mới
        </Link>
      </div>

      {weddings.length === 0 ? (
        <div className="card mt-8 text-center">
          <p className="text-4xl"><Icon name="invite" /></p>
          <p className="mt-3 text-stone-600">Bạn chưa có thiệp nào. Tạo thiệp đầu tiên chỉ mất vài phút.</p>
        </div>
      ) : (
        <ul className="ui-reveal-grid mt-8 grid gap-4 sm:grid-cols-2">
          {weddings.map((w) => (
            <li key={w.id}>
              <Link href={`/quan-ly/${w.id}`} className="card block transition hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold">
                    {w.groomName} &amp; {w.brideName}
                  </h2>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                      w.plan === "FREE" ? "bg-stone-100 text-stone-600" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {PLANS[w.plan].label}
                  </span>
                </div>
                <p className="mt-1 text-sm capitalize text-stone-600">{formatWeddingDate(w.eventDate)}</p>
                <p className="mt-3 text-xs text-stone-500">
                  Mẫu {getTemplate(w.templateId).name} · {w._count.rsvps} phản hồi · {w._count.photos} ảnh
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
