import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { STUDIO_FEED_TAG } from "./studio-tags";
import { VENDOR_TAG, vendorTag, type VendorCategory } from "./vendors";

/**
 * Đọc công khai của Dịch vụ cưới ("use cache"): chỉ trang APPROVED, chưa bị ẩn, chủ chưa bị khóa.
 * Lọc theo vị trí / tỉnh làm theo từng request (ngoài cache) trên danh sách đã cache theo danh mục.
 * Mọi thay đổi gọi updateTag(VENDOR_TAG), thay đổi một trang gọi thêm updateTag(vendorTag(slug)).
 */

export const PUBLIC_VENDOR = {
  status: "APPROVED",
  hiddenAt: null,
  OR: [{ ownerId: null }, { owner: { blockedAt: null } }],
} satisfies Prisma.VendorWhereInput;

const CARD = {
  id: true,
  slug: true,
  category: true,
  name: true,
  tagline: true,
  province: true,
  address: true,
  lat: true,
  lng: true,
  googlePlaceId: true,
  externalPlaceId: true,
  isClaimed: true,
  priceFrom: true,
  createdAt: true,
  images: { select: { key: true }, orderBy: { sortOrder: "asc" }, take: 1 },
  profile: { select: { username: true, isPublic: true } },
} as const;

/** Mọi nhà cung cấp đã duyệt của một danh mục (hoặc tất cả), mới nhất trước */
export async function getVendors(category: VendorCategory | null) {
  "use cache";
  cacheTag(VENDOR_TAG);
  cacheLife("hours");
  return db.vendor.findMany({
    where: { ...PUBLIC_VENDOR, ...(category && { category }) },
    select: CARD,
    orderBy: { createdAt: "desc" },
    take: 600,
  });
}

export type VendorCard = Awaited<ReturnType<typeof getVendors>>[number];

export async function getVendor(slug: string) {
  "use cache";
  cacheTag(VENDOR_TAG, vendorTag(slug));
  cacheLife("hours");
  return db.vendor.findFirst({
    where: { slug, ...PUBLIC_VENDOR },
    select: {
      ...CARD,
      description: true,
      phone: true,
      zalo: true,
      websiteUrl: true,
      facebookUrl: true,
      updatedAt: true,
      images: { select: { id: true, key: true, width: true, height: true }, orderBy: { sortOrder: "asc" } },
      profile: { select: { username: true, displayName: true, isPublic: true } },
    },
  });
}

/** Studio nhiếp ảnh công khai có ghi khu vực: hiện trong mục "Chụp ảnh cưới" theo tỉnh */
export async function getPhotographerStudios() {
  "use cache";
  cacheTag(STUDIO_FEED_TAG);
  cacheLife("hours");
  return db.creatorProfile.findMany({
    where: { isPublic: true, role: "PHOTOGRAPHER", user: { blockedAt: null } },
    select: { id: true, username: true, displayName: true, avatarKey: true, location: true, specialties: true, _count: { select: { followers: true } } },
    orderBy: { updatedAt: "desc" },
    take: 300,
  });
}
