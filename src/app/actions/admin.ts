"use server";

import { randomBytes } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import type { Plan } from "@/generated/prisma/enums";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/lib/db";
import { MOMENTS_TAG } from "@/lib/moments";
import { PLANS } from "@/lib/plans";
import { weddingTag } from "@/lib/public-data";

/*
 * Thao tác của admin. Mỗi hàm tự gọi requireAdmin(): server action là endpoint công khai,
 * không được dựa vào việc trang /admin đã kiểm tra quyền.
 */

/** Khóa / mở khóa tài khoản thường (không khóa được admin, kể cả chính mình). */
export async function setUserBlocked(userId: string, blocked: boolean) {
  await requireAdmin();
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!user || user.role === "ADMIN") return;
  await db.user.update({ where: { id: userId }, data: { blockedAt: blocked ? new Date() : null } });
  // Ảnh công khai của người bị khóa cũng không hiện nữa (lọc trong lib/moments)
  updateTag(MOMENTS_TAG);
  refresh();
}

/**
 * Đổi gói của một đám cưới. Nâng lên Premium thủ công (VD khách đã chuyển khoản) thì ghi một
 * Order đã thanh toán để thống kê doanh thu khớp.
 */
export async function setWeddingPlan(weddingId: string, plan: Plan, rawNote = "") {
  const admin = await requireAdmin();
  const wedding = await db.wedding.findUnique({ where: { id: weddingId }, select: { slug: true, ownerId: true, plan: true } });
  if (!wedding || wedding.plan === plan) return;
  const note = String(rawNote).trim().slice(0, 200);

  await db.$transaction(async (tx) => {
    await tx.wedding.update({ where: { id: weddingId }, data: { plan } });
    if (plan === "PREMIUM") {
      await tx.order.create({
        data: {
          code: `AD${randomBytes(4).toString("hex").toUpperCase()}`,
          userId: wedding.ownerId,
          weddingId,
          amount: PLANS.PREMIUM.price,
          status: "PAID",
          paidAt: new Date(),
          note: `Nâng cấp thủ công bởi ${admin.email}${note ? `: ${note}` : ""}`,
        },
      });
    }
  });
  updateTag(weddingTag(wedding.slug));
  refresh();
}

/** Ẩn thiệp vi phạm (trang công khai trả 404) hoặc hiện lại. */
export async function setWeddingHidden(weddingId: string, hidden: boolean) {
  await requireAdmin();
  const wedding = await db.wedding.update({
    where: { id: weddingId },
    data: { hiddenAt: hidden ? new Date() : null },
    select: { slug: true },
  });
  updateTag(weddingTag(wedding.slug));
  updateTag(MOMENTS_TAG);
  refresh();
}

/** Duyệt hoặc từ chối ảnh xin công khai. */
export async function moderatePhoto(photoId: string, approve: boolean) {
  await requireAdmin();
  await db.photo.update({
    where: { id: photoId },
    data: approve ? { shareStatus: "APPROVED", sharedAt: new Date() } : { shareStatus: "REJECTED" },
  });
  if (!approve) await db.photoReport.updateMany({ where: { photoId, resolvedAt: null }, data: { resolvedAt: new Date() } });
  updateTag(MOMENTS_TAG);
  refresh();
}

/** Xử lý báo cáo: gỡ ảnh (từ chối) hoặc bỏ qua báo cáo. Đóng mọi báo cáo của ảnh đó. */
export async function resolveReports(photoId: string, removePhoto: boolean) {
  await requireAdmin();
  if (removePhoto) await db.photo.update({ where: { id: photoId }, data: { shareStatus: "REJECTED" } });
  await db.photoReport.updateMany({ where: { photoId, resolvedAt: null }, data: { resolvedAt: new Date() } });
  updateTag(MOMENTS_TAG);
  refresh();
}
