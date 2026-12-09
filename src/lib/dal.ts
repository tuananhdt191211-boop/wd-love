import "server-only";
import { cache } from "react";
import { redirect, notFound } from "next/navigation";
import { db } from "./db";
import { getSession } from "./session";

/**
- Data Access Layer: mọi truy cập dữ liệu cần đăng nhập đi qua đây,
- để việc kiểm tra quyền nằm sát dữ liệu chứ không phụ thuộc giao diện.
 */

/** Người đang đăng nhập; tài khoản bị khóa coi như chưa đăng nhập. */
export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session?.userId) return null;

  try {
    const user = await db.user.findUnique({
      where: { id: session.userId },
      select: { id: true, name: true, email: true, role: true, blockedAt: true, avatarKey: true },
    });
    return user && !user.blockedAt ? user : null;
  } catch (error) {
    console.error("Temp bypass getCurrentUser:", error);
    return null;
  }
});

/** Thông tin cho menu tài khoản trên header (ảnh, tên, Studio nếu có); null = chưa đăng nhập */
export const getMenuUser = cache(async () => {
  const user = await getCurrentUser();
  if (!user) return null;
  const studio = await db.creatorProfile.findUnique({ where: { userId: user.id }, select: { username: true, role: true, isPublic: true } });
  return {
    name: user.name || user.email.split("@")[0],
    email: user.email,
    avatarKey: user.avatarKey,
    isAdmin: user.role === "ADMIN",
    studio,
  };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/dang-nhap");
  return user;
}

/**
- Bắt buộc là admin. Chưa đăng nhập: về trang đăng nhập admin.
- Đăng nhập bằng tài khoản thường: 404 (không để lộ khu quản trị).
- Mọi trang và server action của /admin phải gọi hàm này.
 */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/dang-nhap");
  if (user.role !== "ADMIN") notFound();
  return user;
}

export async function getMyWeddings() {
  const user = await requireUser();
  return db.wedding.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { rsvps: true, photos: true } } },
  });
}

/** Lấy đám cưới của chính người đang đăng nhập; của người khác thì trả 404. */
export async function getMyWedding(id: string) {
  const user = await requireUser();
  const wedding = await db.wedding.findFirst({ where: { id, ownerId: user.id } });
  if (!wedding) notFound();
  return wedding;
}

export async function getMyWeddingRsvps(id: string) {
  const wedding = await getMyWedding(id);
  return db.rsvp.findMany({
    where: { weddingId: wedding.id },
    orderBy: { createdAt: "desc" },
  });
}

export async function getMyWeddingWishes(id: string) {
  const wedding = await getMyWedding(id);
  return db.wish.findMany({
    where: { weddingId: wedding.id },
    orderBy: { createdAt: "desc" },
  });
}

/** Yêu cầu bài hát: chưa phát lên trước, mới nhất trước */
export async function getMyWeddingSongRequests(id: string) {
  const wedding = await getMyWedding(id);
  return db.songRequest.findMany({
    where: { weddingId: wedding.id },
    orderBy: [{ played: "asc" }, { createdAt: "desc" }],
  });
}

export async function getMyWeddingPhotos(id: string) {
  const wedding = await getMyWedding(id);
  return db.photo.findMany({
    where: { weddingId: wedding.id },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, storageKey: true, shareStatus: true },
  });
}