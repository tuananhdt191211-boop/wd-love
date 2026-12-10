/* eslint-disable @next/next/no-img-element -- ảnh nhà cung cấp đã nén sẵn, phát qua /media */
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { display } from "@/components/site/Brand";
import { requireUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { provinceName, VENDOR_LIMITS, vendorCategory, vendorImageUrl } from "@/lib/vendors";
import { ClaimForm } from "./ClaimForm";
import { Icon } from "@/components/MenuIcon";

export const metadata: Metadata = { title: "Nhận quản lý trang", robots: { index: false } };

/** Gửi yêu cầu nhận quản lý một trang Studio cưới nhập sẵn (chưa có chủ) */
export default async function ClaimVendorPage({ params }: PageProps<"/quan-ly/dich-vu/nhan-trang/[slug]">) {
  const [user, { slug }] = await Promise.all([requireUser(), params]);
  const vendor = await db.vendor.findFirst({
    where: { slug, status: "APPROVED", hiddenAt: null },
    select: { id: true, slug: true, name: true, category: true, province: true, address: true, isClaimed: true, ownerId: true, images: { select: { key: true }, orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  if (!vendor || vendor.isClaimed || vendor.ownerId) redirect(`/dich-vu-cuoi/${encodeURIComponent(slug)}`);

  const [mine, owned, pendingCount] = await Promise.all([
    db.vendorClaim.findFirst({
      where: { vendorId: vendor.id, userId: user.id },
      orderBy: { createdAt: "desc" },
      select: { status: true, rejectReason: true, createdAt: true },
    }),
    db.vendor.count({ where: { ownerId: user.id } }),
    db.vendorClaim.count({ where: { userId: user.id, status: "PENDING" } }),
  ]);
  const cat = vendorCategory(vendor.category);
  const full = user.role !== "ADMIN" && owned + pendingCount >= VENDOR_LIMITS.perOwner && mine?.status !== "PENDING";

  return (
    <div className="mx-auto max-w-2xl">
      <Link href={`/dich-vu-cuoi/${vendor.slug}`} className="text-sm font-semibold text-stone-500 hover:text-stone-900">
        ← Về trang {vendor.name}
      </Link>
      <h1 className={`${display.className} mt-3 text-3xl sm:text-4xl`}>Nhận quản lý trang</h1>
      <p className="mt-2 text-sm leading-relaxed text-stone-500">
        Sau khi đối chiếu, trang sẽ chuyển sang tài khoản của bạn với huy hiệu <b className="text-emerald-700">✓ Đã xác thực</b>: bạn tự cập nhật ảnh, bảng giá,
        liên hệ và nhận khách đặt lịch.
      </p>

      <div className="card mt-6 flex items-center gap-4 !p-4">
        <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-rose-100 to-amber-100">
          {vendor.images[0] ? (
            <img src={vendorImageUrl(vendor.images[0].key, "sm")} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full items-center justify-center text-3xl">{cat && <Icon name={cat.icon} className="text-rose-300" />}</span>
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate font-semibold text-stone-900">{vendor.name}</p>
          <p className="truncate text-sm text-stone-500">
            {cat?.label} · {[vendor.address, provinceName(vendor.province)].filter(Boolean).join(", ")}
          </p>
        </div>
      </div>

      {mine?.status === "PENDING" ? (
        <div className="mt-6 rounded-3xl bg-amber-50 p-6 text-amber-900 ring-1 ring-amber-200">
          <p className="font-semibold"><Icon name="calendar" /> Yêu cầu của bạn đang chờ duyệt</p>
          <p className="mt-1 text-sm">
            Gửi lúc {mine.createdAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}. Chúng tôi thường phản hồi trong 1–2 ngày làm việc, có thể gọi
            vào số bạn để lại để đối chiếu. Theo dõi ở{" "}
            <Link href="/quan-ly/dich-vu" className="font-semibold underline">
              Dịch vụ của tôi
            </Link>
            .
          </p>
        </div>
      ) : full ? (
        <p className="mt-6 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-700">
          Mỗi tài khoản quản lý tối đa {VENDOR_LIMITS.perOwner} trang (tính cả yêu cầu đang chờ duyệt).
        </p>
      ) : (
        <>
          {mine?.status === "REJECTED" && (
            <p className="mt-6 rounded-2xl bg-red-50 px-5 py-4 text-sm text-red-700">
              Yêu cầu trước chưa được duyệt{mine.rejectReason ? `: ${mine.rejectReason}` : "."} Bạn có thể bổ sung thông tin và gửi lại.
            </p>
          )}
          <div className="card mt-6">
            <ClaimForm slug={vendor.slug} defaultName={user.name} />
          </div>
        </>
      )}
    </div>
  );
}
