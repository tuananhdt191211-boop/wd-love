/* eslint-disable @next/next/no-img-element -- ảnh Studio đi qua route có kiểm tra quyền */
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Landing } from "../Landing";
import { SiteFooter, SiteHeader } from "@/components/site/Brand";
import { dayKey, formatDay, formatVnd, rangeLabel } from "@/lib/booking";
import { getCurrentUser } from "@/lib/dal";
import { formatWeddingDate } from "@/lib/dates";
import { getStudioHome, getWeddingHome } from "@/lib/home";
import { PLANS } from "@/lib/plans";
import { studioMediaUrl } from "@/lib/studio-tags";
import { getFeaturedMedia } from "@/lib/trending";
import { Icon, type IconName } from "@/components/MenuIcon";

export const metadata: Metadata = { title: "Trang chủ", robots: { index: false, follow: false } };

/**
 * Trang chủ cá nhân: src/proxy.ts đổi "/" sang đây khi trình duyệt có cookie phiên (đường dẫn vẫn là "/").
 * Cô dâu chú rể thấy thiệp sắp cưới và số liệu khách; thợ chụp / họa sĩ thấy việc hôm nay, ngày mai.
 * Cookie hết hạn / không hợp lệ thì hiện trang giới thiệu như khách.
 */
export default async function PersonalHome() {
  const user = await getCurrentUser();
  if (!user) return <Landing lang="vi" />;
  const [wedding, studio] = await Promise.all([getWeddingHome(user.id), getStudioHome(user.id)]);
  // Tên người Việt gọi bằng chữ cuối ("Nguyễn Thu Trang" → Trang); tên ngắn (vd "Mây Studio") giữ nguyên
  const words = (user.name || user.email.split("@")[0]).trim().split(/\s+/);
  const name = words.length >= 3 ? words.at(-1) : words.join(" ");
  const creator = studio?.creator ?? null;
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  const hello = hour < 11 ? "Chào buổi sáng" : hour < 14 ? "Chào buổi trưa" : hour < 18 ? "Chào buổi chiều" : "Chào buổi tối";

  type Action = [href: string, icon: IconName, label: string];
  const weddingActions: Action[] = wedding
    ? [
        [`/quan-ly/${wedding.focus.id}`, "edit", "Sửa thiệp"],
        [`/quan-ly/${wedding.focus.id}/khach-moi`, "users", "Khách mời"],
      ]
    : [["/quan-ly/tao-moi", "invite", "Tạo thiệp"]];
  const studioActions: Action[] = creator
    ? [
        ["/quan-ly/studio", "camera", "Studio"],
        ["/quan-ly/studio/lich", "calendar", "Lịch"],
        ["/quan-ly/studio/hop-dong", "contract", "Hợp đồng"],
      ]
    : [];
  // Thợ chưa có thiệp: việc của Studio lên trước
  const actions: Action[] = [
    ...(creator && !wedding ? [...studioActions, ...weddingActions] : [...weddingActions, ...studioActions]),
    ["/mau-thiep", "palette", "Mẫu thiệp"],
    ["/kham-pha", "compass", "Khám phá"],
    ["/cong-dong", "comment", "Cộng đồng"],
  ];

  return (
    <div className="br-theme relative isolate flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-6 sm:px-5 sm:pt-8">
        <p className="text-sm font-medium text-stone-500 first-letter:uppercase">{formatDay(dayKey(new Date()))}</p>
        <h1 className="mt-1 text-2xl font-bold text-stone-900 sm:text-3xl">
          {hello}, {name} <Icon name="wave" />
        </h1>

        <nav className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Lối tắt">
          {actions.map(([href, icon, label]) => (
            <Link
              key={href}
              href={href}
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 shadow-sm ring-1 ring-stone-200/70 transition hover:ring-rose-300 active:bg-stone-50"
            >
              <Icon name={icon} />
              {label}
            </Link>
          ))}
        </nav>

        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            {wedding ? <WeddingCard data={wedding} /> : !creator && <Welcome hasStudio={!!studio} />}
            {creator && studio && <StudioCard profile={studio.profile} data={creator} />}
            {studio && !creator && (
              <Card title="Hồ sơ tìm thợ" href="/quan-ly/studio" more="Sửa hồ sơ">
                <p className="text-sm text-stone-600">Thợ chụp, họa sĩ xem nhu cầu của bạn ở Khám phá → Khách tìm thợ và liên hệ qua Zalo.</p>
              </Card>
            )}
          </div>
          <div className="space-y-5">
            {creator && !wedding && (
              <Card title="Thiệp cưới online">
                <p className="text-sm text-stone-600">Làm thiệp cho chính bạn hoặc tặng khách hàng: 200+ mẫu, gửi qua Zalo, khách xác nhận dự tiệc ngay trên thiệp.</p>
                <Link href="/quan-ly/tao-moi" className="btn-secondary mt-3 inline-flex">
                  Tạo thiệp miễn phí
                </Link>
              </Card>
            )}
            <Suspense fallback={<div className="h-56 animate-pulse rounded-3xl bg-stone-200/60" />}>
              <Featured />
            </Suspense>
            <p className="px-1 text-center text-xs text-stone-500">
              <Link href="/gioi-thieu" className="font-semibold text-stone-600 underline-offset-2 hover:underline">
                Trang giới thiệu
              </Link>{" "}
              ·{" "}
              <Link href="/gioi-thieu#bang-gia" className="font-semibold text-stone-600 underline-offset-2 hover:underline">
                Bảng giá
              </Link>
              {user.role === "ADMIN" && (
                <>
                  {" "}
                  ·{" "}
                  <Link href="/admin" className="font-semibold text-stone-600 underline-offset-2 hover:underline">
                    Quản trị
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function Card({ title, href, more, children, className = "" }: { title: ReactNode; href?: string; more?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-200/70 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="min-w-0 truncate text-base font-bold text-stone-900">{title}</h2>
        {href && (
          <Link href={href} className="shrink-0 whitespace-nowrap text-sm font-semibold text-rose-600">
            {more ?? "Xem"} ›
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-stone-50 px-3 py-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-0.5 text-xl font-bold text-stone-900">{value}</p>
      {sub && <p className="text-xs text-stone-500">{sub}</p>}
    </div>
  );
}

function Welcome({ hasStudio }: { hasStudio: boolean }) {
  return (
    <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-rose-50 via-white to-orange-50 p-6 shadow-sm ring-1 ring-rose-100">
      <p className="text-4xl" aria-hidden>
        <Icon name="invite" />
      </p>
      <h2 className="mt-2 text-xl font-bold text-stone-900">Bắt đầu thiệp cưới của bạn</h2>
      <p className="mt-1 text-sm text-stone-600">Chọn một mẫu, điền tên và ngày cưới, gửi link qua Zalo. Mất khoảng 5 phút, miễn phí.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/quan-ly/tao-moi" className="btn-primary">
          Tạo thiệp ngay
        </Link>
        <Link href="/mau-thiep" className="btn-secondary">
          Xem mẫu thiệp
        </Link>
      </div>
      {!hasStudio && (
        <p className="mt-5 border-t border-rose-100 pt-4 text-sm text-stone-600">
          Bạn là thợ chụp hoặc họa sĩ?{" "}
          <Link href="/quan-ly/studio" className="font-semibold text-rose-600">
            Tạo Studio miễn phí ›
          </Link>
        </p>
      )}
    </section>
  );
}

function countdown(days: number) {
  if (days > 0) return { big: days.toLocaleString("vi-VN"), small: "ngày nữa là cưới" };
  if (days === 0) return { big: "♥", small: "Hôm nay là ngày cưới!" };
  return { big: (-days).toLocaleString("vi-VN"), small: "ngày từ hôm cưới" };
}

function WeddingCard({ data }: { data: NonNullable<Awaited<ReturnType<typeof getWeddingHome>>> }) {
  const { focus, stats, days, wishes, others } = data;
  const c = countdown(days);
  const id = focus.id;
  // Việc nên làm tiếp (chỉ trước ngày cưới)
  const next: [string, string] | null =
    days < 0
      ? null
      : stats.photos === 0
        ? [`/quan-ly/${id}`, "Thêm ảnh cưới vào album thiệp"]
        : stats.tracks === 0
          ? [`/quan-ly/${id}`, "Chọn nhạc cho thiệp"]
          : stats.guests === 0
            ? [`/quan-ly/${id}/khach-moi`, "Nhập danh sách khách mời để gửi link riêng từng người"]
            : stats.sent < stats.guests
              ? [`/quan-ly/${id}/khach-moi`, `Còn ${stats.guests - stats.sent} khách chưa gửi thiệp`]
              : null;

  return (
    <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-stone-200/70">
      <div className="flex items-center gap-4 bg-gradient-to-br from-rose-500 to-orange-400 p-5 text-white">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/80">Thiệp cưới</p>
          <h2 className="mt-0.5 line-clamp-2 break-words text-xl font-bold leading-tight">
            {focus.groomName} &amp; {focus.brideName}
          </h2>
          <p className="mt-0.5 text-sm capitalize text-white/90">{formatWeddingDate(focus.eventDate)}</p>
          <span className="mt-2 inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">
            {PLANS[focus.plan].label}
            {focus.hiddenAt && " · đang bị ẩn"}
          </span>
        </div>
        <div className="shrink-0 text-center">
          <p className="text-4xl font-bold leading-none">{c.big}</p>
          <p className="mt-1 max-w-[6.5rem] text-xs font-medium text-white/90">{c.small}</p>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Đã gửi" value={stats.guests ? `${stats.sent}/${stats.guests}` : stats.sent} sub="khách mời" />
          <Stat label="Đã mở thiệp" value={stats.opened} sub={stats.guests ? `trên ${stats.guests} khách` : "qua link riêng"} />
          <Stat label="Sẽ đến" value={stats.attending} sub={`${stats.people} người${stats.declined ? ` · ${stats.declined} vắng` : ""}`} />
          <Stat label="Lời chúc mới" value={stats.newWishes} sub="trong 7 ngày" />
        </div>
        {stats.newRsvps > 0 && <p className="text-sm font-semibold text-emerald-700">✓ {stats.newRsvps} khách vừa xác nhận trong 7 ngày qua</p>}

        {next && (
          <Link href={next[0]} className="flex items-center justify-between gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 ring-1 ring-amber-100">
            <span>Việc tiếp theo: {next[1]}</span>
            <span aria-hidden>›</span>
          </Link>
        )}

        {wishes.length > 0 && (
          <ul className="space-y-2">
            {wishes.map((w) => (
              <li key={w.id} className="rounded-2xl bg-rose-50/60 px-4 py-3 text-sm">
                <p className="line-clamp-2 text-stone-700">“{w.message}”</p>
                <p className="mt-1 text-xs font-semibold text-stone-500">{w.name}</p>
              </li>
            ))}
          </ul>
        )}

        <div className="grid grid-cols-3 gap-2">
          <Link href={`/quan-ly/${id}`} className="btn-secondary justify-center whitespace-nowrap text-sm">
            Quản lý
          </Link>
          <Link href={`/quan-ly/${id}/khach-moi`} className="btn-secondary justify-center whitespace-nowrap text-sm">
            Gửi thiệp
          </Link>
          <a href={`/thiep/${focus.slug}`} target="_blank" rel="noopener" className="btn-secondary justify-center whitespace-nowrap text-sm">
            Xem thiệp
          </a>
        </div>

        {others.length > 0 && (
          <p className="text-sm text-stone-500">
            Thiệp khác:{" "}
            {others.map((w, i) => (
              <span key={w.id}>
                {i > 0 && ", "}
                <Link href={`/quan-ly/${w.id}`} className="font-semibold text-stone-700 hover:text-rose-600">
                  {w.groomName} &amp; {w.brideName}
                </Link>
              </span>
            ))}
          </p>
        )}
      </div>
    </section>
  );
}

const ddmm = (d: Date) => {
  const k = dayKey(d);
  return `${k.slice(8)}/${k.slice(5, 7)}`;
};

function trend(cur: number, prev: number) {
  if (cur === prev) return null;
  const up = cur > prev;
  return <span className={`ml-1 text-xs font-semibold ${up ? "text-emerald-600" : "text-stone-400"}`}>{up ? `▲${cur - prev}` : `▼${prev - cur}`}</span>;
}

function StudioCard({
  profile,
  data,
}: {
  profile: NonNullable<Awaited<ReturnType<typeof getStudioHome>>>["profile"];
  data: NonNullable<NonNullable<Awaited<ReturnType<typeof getStudioHome>>>["creator"]>;
}) {
  const { bookings, requests, picks, signed, due, week, todayKey } = data;
  const today = Date.parse(`${todayKey}T00:00:00+07:00`);
  const dayLabel = (d: Date) => (dayKey(d) === todayKey ? "Hôm nay" : d.getTime() >= today ? "Ngày mai" : "Đang diễn ra");
  const news = picks.length + signed.length + due.length + (requests ? 1 : 0);

  return (
    <>
      <Card title={`Lịch hôm nay & ngày mai`} href="/quan-ly/studio/lich" more="Mở lịch">
        {requests > 0 && (
          <Link href="/quan-ly/studio/lich" className="mb-3 flex items-center justify-between rounded-2xl bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 ring-1 ring-amber-100">
            <span><Icon name="calendar" /> {requests} yêu cầu đặt lịch chờ bạn xác nhận</span>
            <span aria-hidden>›</span>
          </Link>
        )}
        {bookings.length === 0 ? (
          <p className="rounded-2xl bg-stone-50 px-4 py-3 text-sm text-stone-500">Không có lịch nào hôm nay và ngày mai.</p>
        ) : (
          <ul className="space-y-2">
            {bookings.map((b) => (
              <li key={b.id}>
                <Link href={`/quan-ly/studio/lich/${b.id}`} className="flex gap-3 rounded-2xl bg-stone-50 px-4 py-3 active:bg-stone-100">
                  <span className="w-[6.5rem] shrink-0 text-xs font-semibold leading-tight text-stone-500">
                    {dayLabel(b.startAt)}
                    <span className="block text-sm text-stone-900">{rangeLabel(b)}</span>
                  </span>
                  <span className="min-w-0 flex-1 text-sm leading-tight">
                    <span className="block truncate font-semibold text-stone-900">{b.isBlock ? `${b.title}` : b.title}</span>
                    <span className="block truncate text-xs text-stone-500">{[b.clientName, b.service, b.location].filter(Boolean).join(" · ")}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {news > 0 && (
        <Card title="Cần bạn xem">
          <ul className="divide-y divide-stone-100 text-sm">
            {picks.map((p) => (
              <Row key={p.id} href={`/quan-ly/studio/${p.album.id}#anh-khach-chon`} icon="checkCircle">
                <b>{p.guestName}</b> đã gửi {p.count} ảnh chọn · {p.album.title}
              </Row>
            ))}
            {signed.map((c) => (
              <Row key={c.id} href={`/quan-ly/studio/hop-dong/${c.id}`} icon="pen">
                <b>{c.clientName}</b> đã ký hợp đồng {c.number}
              </Row>
            ))}
            {due.map((p) => {
              const late = p.dueDate && p.dueDate.getTime() < today;
              return (
                <Row key={p.id} href={`/quan-ly/studio/hop-dong/${p.contract.id}`} icon="wallet">
                  {p.label} {formatVnd(p.amountVnd)} · {p.contract.clientName}{" "}
                  <span className={late ? "font-semibold text-rose-600" : "text-stone-500"}>
                    {late ? "quá hạn" : "hạn"} {p.dueDate && ddmm(p.dueDate)}
                  </span>
                </Row>
              );
            })}
          </ul>
        </Card>
      )}

      <Card title={`${profile.displayName}`} href="/quan-ly/studio" more="Studio">
        {profile._count.albums === 0 ? (
          <Link href="/quan-ly/studio" className="flex items-center justify-between rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
            <span>Tạo album đầu tiên để gửi ảnh cho khách</span>
            <span aria-hidden>›</span>
          </Link>
        ) : (
          <>
            <p className="mb-2 text-xs text-stone-500">7 ngày qua (so với tuần trước)</p>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="Lượt xem" value={<>{week.cur.views}{trend(week.cur.views, week.prev.views)}</>} />
              <Stat label="Lượt thích" value={<>{week.cur.likes}{trend(week.cur.likes, week.prev.likes)}</>} />
              <Stat label="Theo dõi" value={<>{week.cur.follows}{trend(week.cur.follows, week.prev.follows)}</>} />
            </div>
          </>
        )}
        {!profile.isPublic && <p className="mt-3 text-xs text-stone-500">Trang Studio đang ẩn: chỉ album có mã PIN mở được cho khách.</p>}
      </Card>
    </>
  );
}

function Row({ href, icon, children }: { href: string; icon: IconName; children: ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 py-2.5 active:bg-stone-50">
        <Icon name={icon} />
        <span className="min-w-0 flex-1 text-stone-700">{children}</span>
        <span className="text-stone-300" aria-hidden>
          ›
        </span>
      </Link>
    </li>
  );
}

async function Featured() {
  const items = (await getFeaturedMedia(9)).slice(0, 9);
  if (!items.length) return null;
  return (
    <Card title="Nổi bật tuần này" href="/kham-pha" more="Khám phá">
      <ul className="grid grid-cols-3 gap-1.5">
        {items.map((m) => (
          <li key={m.id}>
            <Link href={`/studio/${m.album.profile.username}/${m.album.slug}`} className="relative block aspect-square overflow-hidden rounded-xl bg-stone-100">
              <img src={studioMediaUrl(m.id, "thumb")} alt={m.caption ?? m.album.title} loading="lazy" className="h-full w-full object-cover transition hover:scale-105" />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 truncate text-xs text-stone-500">Từ {[...new Set(items.map((m) => m.album.profile.displayName))].slice(0, 3).join(", ")}…</p>
    </Card>
  );
}
