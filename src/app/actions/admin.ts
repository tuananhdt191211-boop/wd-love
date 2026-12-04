"use server";

import { randomBytes } from "node:crypto";
import { z } from "zod";
import { refresh, updateTag } from "next/cache";
import type { Plan } from "@/generated/prisma/enums";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/lib/db";
import { MOMENTS_TAG } from "@/lib/moments";
import { slugsUsingTrack } from "@/lib/music";
import { PLANS } from "@/lib/plans";
import { weddingTag } from "@/lib/public-data";
import { deleteFile } from "@/lib/storage";
import { formToObject, invalid, trackSchema, type FormState } from "@/lib/validation";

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

/* ---------------- Kho nhạc chung ---------------- */

async function libraryTrack(trackId: string) {
  return db.track.findFirst({ where: { id: trackId, weddingId: null } });
}

/** Sửa tên bài / ca sĩ / nhóm của bài trong kho */
export async function updateLibraryTrack(trackId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const raw = formToObject(formData);
  const parsed = trackSchema.safeParse(raw);
  if (!parsed.success) return invalid(z.flattenError(parsed.error).fieldErrors, raw);
  if (!(await libraryTrack(trackId))) return { message: "Không tìm thấy bài" };
  await db.track.update({ where: { id: trackId }, data: parsed.data });
  for (const slug of await slugsUsingTrack(trackId)) updateTag(weddingTag(slug));
  refresh();
  return { ok: true, message: "Đã lưu", values: raw };
}

/** Xóa bài khỏi kho: bài cũng biến mất khỏi danh sách phát của mọi thiệp đang dùng */
export async function deleteLibraryTrack(trackId: string) {
  await requireAdmin();
  const track = await libraryTrack(trackId);
  if (!track) return;
  const slugs = await slugsUsingTrack(trackId);
  await db.track.delete({ where: { id: trackId } });
  await deleteFile(track.storageKey);
  for (const slug of slugs) updateTag(weddingTag(slug));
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
