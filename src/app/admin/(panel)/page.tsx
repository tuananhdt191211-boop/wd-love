import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/lib/db";
import { formatVnd } from "@/lib/plans";
import { TIME_ZONE } from "@/lib/site";
import { getTemplate } from "@/templates";
import { PlanBadge } from "./ui";

export const metadata = { title: "Tổng quan" };

const DAYS = 14;
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }); // YYYY-MM-DD theo giờ VN
const dayLabel = new Intl.DateTimeFormat("vi-VN", { timeZone: TIME_ZONE, day: "2-digit", month: "2-digit" });
const dateTime = new Intl.DateTimeFormat("vi-VN", { timeZone: TIME_ZONE, dateStyle: "short", timeStyle: "short" });

export default async function AdminDashboard() {
  await requireAdmin();
  const now = new Date();
  const since = new Date(now.getTime() - DAYS * 86_400_000);
  const week = new Date(now.getTime() - 7 * 86_400_000);
  const monthStart = new Date(`${dayKey.format(now).slice(0, 7)}-01T00:00:00+07:00`);

  const [users, newUsers, weddings, premium, revenue, monthRevenue, pending, reports, shared, recentWeddings, recent, orders] =
    await Promise.all([
      db.user.count({ where: { role: "USER" } }),
      db.user.count({ where: { role: "USER", createdAt: { gte: week } } }),
      db.wedding.count(),
      db.wedding.count({ where: { plan: { not: "FREE" } } }),
      db.order.aggregate({ where: { status: "PAID" }, _sum: { amount: true } }),
      db.order.aggregate({ where: { status: "PAID", paidAt: { gte: monthStart } }, _sum: { amount: true } }),
      db.photo.count({ where: { shareStatus: "PENDING" } }),
      db.photoReport.count({ where: { resolvedAt: null } }),
      db.photo.count({ where: { shareStatus: "APPROVED" } }),
      db.wedding.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
      db.wedding.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        select: { id: true, slug: true, groomName: true, brideName: true, templateId: true, plan: true, createdAt: true, owner: { select: { email: true } } },
      }),
      db.order.findMany({
        where: { status: "PAID" },
        orderBy: { paidAt: "desc" },
        take: 5,
        select: { id: true, amount: true, paidAt: true, note: true, wedding: { select: { groomName: true, brideName: true } } },
      }),
    ]);

  // Số thiệp mới mỗi ngày trong 14 ngày gần nhất (theo giờ Việt Nam)
  const counts = new Map<string, number>();
  for (const w of recentWeddings) counts.set(dayKey.format(w.createdAt), (counts.get(dayKey.format(w.createdAt)) ?? 0) + 1);
  const series = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(now.getTime() - (DAYS - 1 - i) * 86_400_000);
    return { key: dayKey.format(d), label: dayLabel.format(d), value: counts.get(dayKey.format(d)) ?? 0 };
  });
  const max = Math.max(1, ...series.map((s) => s.value));
  const peak = series.reduce((a, b) => (b.value > a.value ? b : a), series[0]);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Tổng quan</h1>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Người dùng" value={users.toLocaleString("vi-VN")} sub={`+${newUsers} trong 7 ngày`} href="/admin/nguoi-dung" />
        <Stat
          label="Thiệp cưới"
          value={weddings.toLocaleString("vi-VN")}
          sub={`${premium} trả phí (${weddings ? Math.round((premium / weddings) * 100) : 0}%)`}
          href="/admin/thiep"
        />
        <Stat label="Doanh thu" value={formatVnd(revenue._sum.amount ?? 0)} sub={`Tháng này: ${formatVnd(monthRevenue._sum.amount ?? 0)}`} />
        <Stat
          label="Kiểm duyệt"
          value={`${pending + reports}`}
          sub={`${pending} ảnh chờ duyệt · ${reports} báo cáo · ${shared} đang công khai`}
          href="/admin/kiem-duyet"
          alert={pending + reports > 0}
        />
      </div>

      {/* Biểu đồ cột: thiệp mới theo ngày */}
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">Thiệp mới tạo · {DAYS} ngày gần nhất</h2>
          <span className="text-sm text-stone-500">Tổng {recentWeddings.length}</span>
        </div>
        <div className="relative mt-6 h-44" aria-hidden>
          <div className="absolute inset-x-0 bottom-0 border-t border-stone-300" />
          <div className="absolute inset-x-0 top-0 border-t border-dashed border-stone-200" />
          <span className="absolute -top-2 right-0 bg-white pl-1 text-[10px] text-stone-400">{max}</span>
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {series.map((s) => (
              <div key={s.key} className="group relative flex h-full flex-1 items-end justify-center">
                <div
                  className="w-full max-w-7 rounded-t-[4px] bg-brand transition group-hover:bg-brand-dark"
                  style={{ height: s.value ? `${(s.value / max) * 100}%` : 0 }}
                />
                {s === peak && s.value > 0 && (
                  <span className="absolute text-[11px] font-semibold text-stone-700" style={{ bottom: `calc(${(s.value / max) * 100}% + 4px)` }}>
                    {s.value}
                  </span>
                )}
                <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-md bg-stone-900 px-2 py-1 text-xs text-white group-hover:block">
                  {s.label}: {s.value} thiệp
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-1 flex gap-[2px] text-[10px] text-stone-400" aria-hidden>
          {series.map((s, i) => (
            <span key={s.key} className="flex-1 text-center">
              {i % 2 === 0 ? s.label : ""}
            </span>
          ))}
        </div>
        <table className="sr-only">
          <caption>Số thiệp mới tạo theo ngày</caption>
          <tbody>
            {series.map((s) => (
              <tr key={s.key}>
                <th>{s.label}</th>
                <td>{s.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-semibold">Thiệp mới nhất</h2>
          <ul className="divide-y divide-stone-100 text-sm">
            {recent.map((w) => (
              <li key={w.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <a href={`/thiep/${w.slug}`} target="_blank" rel="noopener" className="font-semibold hover:underline">
                    {w.groomName} &amp; {w.brideName}
                  </a>
                  <p className="truncate text-xs text-stone-500">
                    {w.owner.email} · {getTemplate(w.templateId).name} · {dateTime.format(w.createdAt)}
                  </p>
                </div>
                <PlanBadge plan={w.plan} />
              </li>
            ))}
            {recent.length === 0 && <li className="py-6 text-center text-stone-500">Chưa có thiệp nào</li>}
          </ul>
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-semibold">Thanh toán gần đây</h2>
            <Link href="/admin/don-hang" className="text-xs text-brand hover:underline">
              Tất cả đơn →
            </Link>
          </div>
          <ul className="divide-y divide-stone-100 text-sm">
            {orders.map((o) => (
              <li key={o.id} className="py-2">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold">
                    {o.wedding.groomName} &amp; {o.wedding.brideName}
                  </span>
                  <span className="tabular-nums">{formatVnd(o.amount)}</span>
                </div>
                <p className="truncate text-xs text-stone-500">
                  {o.paidAt && dateTime.format(o.paidAt)}
                  {o.note && ` · ${o.note}`}
                </p>
              </li>
            ))}
            {orders.length === 0 && <li className="py-6 text-center text-stone-500">Chưa có thanh toán</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, href, alert }: { label: string; value: string; sub: string; href?: string; alert?: boolean }) {
  const body = (
    <>
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      <p className={`mt-1 text-xs ${alert ? "font-semibold text-rose-600" : "text-stone-500"}`}>
        {alert && "● "}
        {sub}
      </p>
    </>
  );
  const cls = "block rounded-2xl bg-white p-4 shadow-sm";
  return href ? (
    <Link href={href} className={`${cls} transition hover:shadow-md`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
