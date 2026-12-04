import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "./db";

export const weddingTag = (slug: string) => `wedding:${slug}`;

/**
 * Dữ liệu thiệp công khai (không cần đăng nhập). Được cache trên server vì
 * một thiệp có thể được hàng trăm khách mở cùng lúc. Sửa thiệp hoặc có lời chúc mới
 * phải gọi updateTag(weddingTag(slug)).
 */
export async function getPublicWedding(slug: string) {
  "use cache";
  cacheTag(weddingTag(slug));
  cacheLife("days");

  // Thiệp bị admin ẩn thì coi như không tồn tại (404)
  return db.wedding.findFirst({
    where: { slug, hiddenAt: null },
    omit: { ownerId: true, createdAt: true, updatedAt: true, hiddenAt: true },
    include: {
      wishes: {
        where: { hidden: false },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: { id: true, name: true, message: true, createdAt: true },
      },
      photos: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, storageKey: true, width: true, height: true },
      },
    },
  });
}

export type PublicWedding = NonNullable<Awaited<ReturnType<typeof getPublicWedding>>>;
