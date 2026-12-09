/* eslint-disable @next/next/no-img-element -- ảnh nhà cung cấp đã nén sẵn khi tải lên */
import Link from "next/link";
import { adminDeleteVendor, moderateVendor } from "@/app/actions/vendors";
import type { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/lib/db";
import { formatPrice, provinceName, vendorCategory, vendorImageUrl } from "@/lib/vendors";
import { ActionButton } from "../ActionButton";
import { Pagination, Pill, pageParam, strParam } from "../ui";
import { ReasonButton } from "./ReasonButton";

export const metadata = { title: "Dịch vụ cưới" };

const TABS: [string, string, Prisma.VendorWhereInput][] = [
  ["", "Chờ duyệt", { status: "PENDING" }],
  ["dang-hien", "Đang hiện", { status: "APPROVED", hiddenAt: null }],
  ["da-an", "Đã ẩn", { hiddenAt: { not: null } }],
  ["tu-choi", "Bị từ chối", { status: "REJECTED" }],
];
const PER_PAGE = 20;

export default async function AdminVendorsPage({ searchParams }: PageProps<"/admin/dich-vu">) {
  await requireAdmin();
  const sp = await searchParams;
  const tabKey = strParam(sp.tab);
  const [, , where] = TABS.find(([k]) => k === tabKey) ?? TABS[0];
  const page = pageParam(sp.trang);

  const [counts, rows] = await Promise.all([
    Promise.all(TABS.map(([, , w]) => db.vendor.count({ where: w }))),
    db.vendor.findMany({
      where,
      include: {
        owner: { select: { name: true, email: true, blockedAt: true } },
        images: { select: { id: true, key: true }, orderBy: { sortOrder: "asc" } },
      },
      // Chờ duyệt: cũ nhất trước để không ai phải chờ lâu
      orderBy: { updatedAt: tabKey === "" ? "asc" : "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE + 1,
    }),
  ]);
  const vendors = rows.slice(0, PER_PAGE);
  const href = (p: number) => `/admin/dich-vu?${new URLSearchParams({ ...(tabKey && { tab: tabKey }), ...(p > 1 && { trang: String(p) }) })}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Dịch vụ cưới</h1>
        <Link href="/quan-ly/dich-vu/moi" className="rounded-lg bg-stone-900 px-3 py-1.5 text-sm font-semibold text-white">
          ＋ Thêm nhà cung cấp
        </Link>
      </div>
      <p className="max-w-2xl text-sm text-stone-600">
        Trang nhà cung cấp tự đăng chỉ hiện trên{" "}
        <Link href="/dich-vu-cuoi" className="text-brand underline">
          /dich-vu-cuoi
        </Link>{" "}
        sau khi được duyệt; trang đã duyệt mà chủ sửa sẽ quay lại hàng chờ. Trang admin tự thêm hiện ngay. Từ chối hoặc ẩn thì ghi lý do để chủ trang sửa.
      </p>

      <nav className="flex flex-wrap gap-2 text-sm">
        {TABS.map(([k, label], i) => (
          <Link
            key={k}
            href={k ? `/admin/dich-vu?tab=${k}` : "/admin/dich-vu"}
            className={`rounded-full px-4 py-1.5 font-semibold ${k === tabKey ? "bg-stone-900 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"}`}
          >
            {label} <span className="opacity-60">{counts[i]}</span>
          </Link>
        ))}
      </nav>

      {vendors.length === 0 ? (
        <p className="rounded-2xl bg-white p-10 text-center text-sm text-stone-500">Không có trang nào.</p>
      ) : (
        <ul className="space-y-4">
          {vendors.map((v) => {
            const cat = vendorCategory(v.category);
            return (
              <li key={v.id} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                  <Pill tone="stone">
                    {cat?.icon} {cat?.label}
                  </Pill>
                  <span>{provinceName(v.province)}</span>
                  {v.owner ? (
                    <span>
                      · {v.owner.name} · {v.owner.email}
                    </span>
                  ) : (
                    <span>· (không còn chủ)</span>
                  )}
                  {v.owner?.blockedAt && <Pill tone="red">Chủ bị khóa</Pill>}
                  {v.hiddenAt && <Pill tone="amber">Đang ẩn</Pill>}
                  {v.googlePlaceId && <Pill tone="green">Google Maps</Pill>}
                </div>
                <p className="mt-2 font-semibold">{v.name}</p>
                {v.tagline && <p className="text-sm text-stone-600">{v.tagline}</p>}
                <p className="mt-1 text-xs text-stone-500">
                  {[v.address, v.phone && `☎ ${v.phone}`, v.zalo && `Zalo ${v.zalo}`, v.priceFrom != null && `Từ ${formatPrice(v.priceFrom)}`].filter(Boolean).join(" · ")}
                </p>
                {(v.websiteUrl || v.facebookUrl) && (
                  <p className="mt-1 flex flex-wrap gap-3 text-xs">
                    {[v.websiteUrl, v.facebookUrl].filter(Boolean).map((u) => (
                      <a key={u} href={u!} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-brand underline">
                        {u}
                      </a>
                    ))}
                  </p>
                )}
                {v.rejectReason && <p className="mt-2 text-xs text-rose-700">Lý do: {v.rejectReason}</p>}
                {v.images.length > 0 && (
                  <div className="mt-3 flex gap-2 overflow-x-auto">
                    {v.images.map((img) => (
                      <a key={img.id} href={vendorImageUrl(img.key)} target="_blank" className="shrink-0">
                        <img src={vendorImageUrl(img.key, "sm")} alt="" className="h-20 w-28 rounded-lg object-cover" />
                      </a>
                    ))}
                  </div>
                )}
                {v.description && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-sm font-semibold text-stone-600">Đọc giới thiệu</summary>
                    <p className="mt-2 whitespace-pre-line rounded-xl bg-stone-50 p-4 text-sm text-stone-700">{v.description}</p>
                  </details>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {(v.status !== "APPROVED" || v.hiddenAt) && (
                    <ActionButton tone="primary" action={moderateVendor.bind(null, v.id, "approve", undefined)}>
                      Duyệt & hiện
                    </ActionButton>
                  )}
                  {v.status === "PENDING" && <ReasonButton id={v.id} mode="reject" />}
                  {v.status === "APPROVED" && !v.hiddenAt && <ReasonButton id={v.id} mode="hide" />}
                  {v.status === "APPROVED" && !v.hiddenAt && (
                    <Link href={`/dich-vu-cuoi/${v.slug}`} className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-semibold text-stone-700">
                      Xem trang ↗
                    </Link>
                  )}
                  <Link href={`/quan-ly/dich-vu/${v.id}`} className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-semibold text-stone-700">
                    Sửa
                  </Link>
                  <ActionButton tone="danger" confirm="Xóa hẳn trang này cùng ảnh?" action={adminDeleteVendor.bind(null, v.id)}>
                    Xóa
                  </ActionButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Pagination page={page} hasMore={rows.length > PER_PAGE} href={href} />
    </div>
  );
}
