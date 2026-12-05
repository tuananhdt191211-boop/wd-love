import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import type { OrderStatus } from "@/generated/prisma/enums";
import { cancelOrder } from "@/app/actions/admin";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/lib/db";
import { paymentAccount, sepayKey } from "@/lib/payments";
import { PLANS, formatVnd } from "@/lib/plans";
import { TIME_ZONE } from "@/lib/site";
import { ActionButton } from "../ActionButton";
import { Pagination, PlanBadge, Pill, SearchBox, pageParam, strParam } from "../ui";
import { ConfirmButton } from "./ConfirmButton";

export const metadata = { title: "Đơn hàng" };

const PAGE = 30;
const dateTime = new Intl.DateTimeFormat("vi-VN", { timeZone: TIME_ZONE, dateStyle: "short", timeStyle: "short" });
const FILTERS: [string, string, OrderStatus | null][] = [
  ["", "Chờ thanh toán", "PENDING"],
  ["da-tra", "Đã thanh toán", "PAID"],
  ["da-huy", "Đã hủy", "CANCELLED"],
  ["tat-ca", "Tất cả", null],
];
const STATUS: Record<OrderStatus, [string, "amber" | "green" | "stone"]> = {
  PENDING: ["Chờ thanh toán", "amber"],
  PAID: ["Đã thanh toán", "green"],
  CANCELLED: ["Đã hủy", "stone"],
};

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/don-hang">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = strParam(sp.q);
  const loc = strParam(sp.loc);
  const status = (FILTERS.find(([v]) => v === loc) ?? FILTERS[0])[2];
  const page = pageParam(sp.trang);

  const where: Prisma.OrderWhereInput = {
    ...(status && { status }),
    ...(q && {
      OR: [
        { code: { contains: q.toUpperCase() } },
        { user: { email: { contains: q, mode: "insensitive" } } },
        { wedding: { groomName: { contains: q, mode: "insensitive" } } },
        { wedding: { brideName: { contains: q, mode: "insensitive" } } },
      ],
    }),
  };
  const [rows, total] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE + 1,
      select: {
        id: true,
        code: true,
        plan: true,
        amount: true,
        paidAmount: true,
        status: true,
        createdAt: true,
        paidAt: true,
        note: true,
        user: { select: { id: true, email: true } },
        wedding: { select: { id: true, slug: true, groomName: true, brideName: true, plan: true } },
      },
    }),
    db.order.count({ where }),
  ]);
  const orders = rows.slice(0, PAGE);
  const href = (p: number) => `/admin/don-hang?${new URLSearchParams({ q, loc, trang: String(p) })}`;
  const [account, webhook] = await Promise.all([paymentAccount(), sepayKey().then(Boolean)]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-2xl font-bold">Đơn hàng</h1>
        <span className="text-sm text-stone-500">{total.toLocaleString("vi-VN")} đơn</span>
      </div>

      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <div className={`rounded-xl p-3 ${account ? "bg-white" : "bg-rose-50 text-rose-800"}`}>
          <b>Tài khoản nhận tiền:</b>{" "}
          {account ? `${account.bank} · ${account.account} · ${account.holder}` : "chưa nhập, khách chưa thanh toán được."}{" "}
          <Link href="/admin/cai-dat" className="font-semibold underline">
            {account ? "Sửa" : "Nhập ngay →"}
          </Link>
        </div>
        <div className={`rounded-xl p-3 ${webhook ? "bg-white" : "bg-amber-50 text-amber-900"}`}>
          <b>Tự động đối soát (SePay):</b>{" "}
          {webhook ? "đang bật. Tiền về là thiệp được nâng gói ngay." : "chưa bật. Đơn phải xác nhận tay ở đây."}{" "}
          <Link href="/admin/cai-dat" className="font-semibold underline">
            Cài đặt
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchBox placeholder="Mã đơn, email, tên cô dâu/chú rể…" q={q} hidden={loc ? { loc } : {}} />
        <div className="flex flex-wrap gap-1 text-sm">
          {FILTERS.map(([v, label]) => (
            <Link
              key={v}
              href={`/admin/don-hang?${new URLSearchParams({ q, loc: v })}`}
              className={`rounded-full px-3 py-1 ${loc === v ? "bg-stone-900 text-white" : "bg-white text-stone-600"}`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>

      <ul className="space-y-3">
        {orders.map((o) => {
          const [label, tone] = STATUS[o.status];
          const partial = o.status === "PENDING" && o.paidAmount ? o.paidAmount : 0;
          return (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold">{o.code}</span>
                  <Pill tone={tone}>{label}</Pill>
                  <span className="text-sm">
                    {PLANS[o.plan].label} · <b className="tabular-nums">{formatVnd(o.amount)}</b>
                  </span>
                  {partial > 0 && <Pill tone="red">Mới nhận {formatVnd(partial)}</Pill>}
                </div>
                <p className="mt-0.5 text-sm">
                  <a href={`/thiep/${o.wedding.slug}`} target="_blank" rel="noopener" className="hover:underline">
                    {o.wedding.groomName} &amp; {o.wedding.brideName}
                  </a>{" "}
                  <PlanBadge plan={o.wedding.plan} />
                </p>
                <p className="mt-0.5 text-xs text-stone-500">
                  <Link href={`/admin/nguoi-dung/${o.user.id}`} className="text-brand hover:underline">
                    {o.user.email}
                  </Link>{" "}
                  · tạo {dateTime.format(o.createdAt)}
                  {o.paidAt && ` · trả ${dateTime.format(o.paidAt)}`}
                </p>
                {o.note && <p className="mt-0.5 text-xs text-stone-500">{o.note}</p>}
              </div>
              {o.status === "PENDING" && (
                <div className="flex flex-wrap gap-2">
                  <ConfirmButton orderId={o.id} code={o.code} amount={formatVnd(o.amount - partial)} />
                  <ActionButton tone="danger" confirm={`Hủy đơn ${o.code}?`} action={cancelOrder.bind(null, o.id)}>
                    Hủy
                  </ActionButton>
                </div>
              )}
            </li>
          );
        })}
        {orders.length === 0 && <li className="rounded-2xl bg-white p-8 text-center text-stone-500">Không có đơn nào</li>}
      </ul>
      <Pagination page={page} hasMore={rows.length > PAGE} href={href} />
    </div>
  );
}
