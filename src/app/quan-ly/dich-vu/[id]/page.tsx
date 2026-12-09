import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { display } from "@/components/site/Brand";
import { requireUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { mapsKey } from "@/lib/google-places";
import { vendorImageUrl } from "@/lib/vendors";
import { VendorForm } from "../VendorForm";

export const metadata: Metadata = { title: "Sửa trang dịch vụ" };

export default async function EditVendorPage({ params }: PageProps<"/quan-ly/dich-vu/[id]">) {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const v = await db.vendor.findUnique({
    where: { id },
    include: { images: { select: { id: true, key: true }, orderBy: { sortOrder: "asc" } } },
  });
  // Chỉ chủ trang (hoặc admin) sửa được
  if (!v || (v.ownerId !== user.id && user.role !== "ADMIN")) notFound();
  const [profile, key] = await Promise.all([
    v.ownerId ? db.creatorProfile.findUnique({ where: { userId: v.ownerId }, select: { id: true } }) : null,
    mapsKey(),
  ]);
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/quan-ly/dich-vu" className="text-sm font-semibold text-stone-500 hover:text-stone-900">
        ← Dịch vụ của tôi
      </Link>
      <h1 className={`${display.className} mt-3 text-3xl sm:text-4xl`}>Sửa trang dịch vụ</h1>
      {v.status === "APPROVED" && user.role !== "ADMIN" && (
        <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Trang đang hiện công khai. Khi lưu, trang sẽ tạm ẩn và chờ duyệt lại.</p>
      )}
      <div className="card mt-8">
        <VendorForm
          isAdmin={user.role === "ADMIN"}
          hasStudio={!!profile}
          mapsEnabled={!!key}
          initial={{
            id: v.id,
            name: v.name,
            category: v.category,
            province: v.province,
            tagline: v.tagline ?? "",
            description: v.description,
            address: v.address ?? "",
            priceFrom: v.priceFrom != null ? String(v.priceFrom) : "",
            phone: v.phone ?? "",
            zalo: v.zalo ?? "",
            websiteUrl: v.websiteUrl ?? "",
            facebookUrl: v.facebookUrl ?? "",
            googlePlaceId: v.googlePlaceId ?? "",
            googlePlaceLabel: v.googlePlaceId ? "Đã gắn địa điểm Google Maps" : "",
            lat: v.lat != null ? String(v.lat) : "",
            lng: v.lng != null ? String(v.lng) : "",
            linkStudio: !!v.profileId,
            images: v.images.map((i) => ({ id: i.id, url: vendorImageUrl(i.key, "sm") })),
          }}
        />
      </div>
    </div>
  );
}
