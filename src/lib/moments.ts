import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";

/** Tag cache của trang Khoảnh khắc: đổi trạng thái chia sẻ, duyệt, ẩn... phải updateTag(MOMENTS_TAG) */
export const MOMENTS_TAG = "moments";
export const MOMENTS_PAGE_SIZE = 30;

export type MomentSort = "moi" | "noi-bat";

/**
 * Ảnh công khai đã duyệt cho trang /khoanh-khac. Chỉ lấy ảnh của thiệp chưa bị ẩn và
 * chủ thiệp chưa bị khóa. Số tim trong cache có thể trễ vài phút; nút tim tự cập nhật số mới.
 */
export async function getMoments(sort: MomentSort, page: number) {
  "use cache";
  cacheTag(MOMENTS_TAG);
  cacheLife("minutes");

  const rows = await db.photo.findMany({
    where: {
      shareStatus: "APPROVED",
      wedding: { hiddenAt: null, owner: { blockedAt: null } },
    },
    orderBy: sort === "noi-bat" ? [{ likeCount: "desc" }, { sharedAt: "desc" }] : [{ sharedAt: "desc" }],
    skip: (page - 1) * MOMENTS_PAGE_SIZE,
    take: MOMENTS_PAGE_SIZE + 1,
    select: {
      id: true,
      storageKey: true,
      width: true,
      height: true,
      likeCount: true,
      wedding: { select: { groomName: true, brideName: true, templateId: true } },
    },
  });
  return { items: rows.slice(0, MOMENTS_PAGE_SIZE), hasMore: rows.length > MOMENTS_PAGE_SIZE };
}

export async function getMomentStats() {
  "use cache";
  cacheTag(MOMENTS_TAG);
  cacheLife("minutes");
  const [photos, couples] = await Promise.all([
    db.photo.count({ where: { shareStatus: "APPROVED", wedding: { hiddenAt: null, owner: { blockedAt: null } } } }),
    db.wedding.count({ where: { hiddenAt: null, photos: { some: { shareStatus: "APPROVED" } } } }),
  ]);
  return { photos, couples };
}
