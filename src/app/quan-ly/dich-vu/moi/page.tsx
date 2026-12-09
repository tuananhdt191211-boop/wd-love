import type { Metadata } from "next";
import Link from "next/link";
import { display } from "@/components/site/Brand";
import { requireUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { mapsKey } from "@/lib/google-places";
import { VendorForm } from "../VendorForm";

export const metadata: Metadata = { title: "Đăng ký nhà cung cấp" };

export default async function NewVendorPage() {
  const user = await requireUser();
  const [profile, key] = await Promise.all([db.creatorProfile.findUnique({ where: { userId: user.id }, select: { id: true } }), mapsKey()]);
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/quan-ly/dich-vu" className="text-sm font-semibold text-stone-500 hover:text-stone-900">
        ← Dịch vụ của tôi
      </Link>
      <h1 className={`${display.className} mt-3 text-3xl sm:text-4xl`}>Đăng ký nhà cung cấp</h1>
      <p className="mt-2 text-sm text-stone-500">Miễn phí. Trang của bạn hiện ở mục Dịch vụ cưới cho các cặp đôi đang tìm quanh khu vực của bạn.</p>
      <div className="card mt-8">
        <VendorForm
          isAdmin={user.role === "ADMIN"}
          hasStudio={!!profile}
          mapsEnabled={!!key}
          initial={{
            name: "",
            category: "",
            province: "",
            tagline: "",
            description: "",
            address: "",
            priceFrom: "",
            phone: "",
            zalo: "",
            websiteUrl: "",
            facebookUrl: "",
            googlePlaceId: "",
            googlePlaceLabel: "",
            lat: "",
            lng: "",
            linkStudio: true,
            images: [],
          }}
        />
      </div>
    </div>
  );
}
