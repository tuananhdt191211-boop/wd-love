import { msgIn } from "@/lib/site-messages";
import { getSiteLang } from "@/lib/site-lang-server";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { getCurrentUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { hit } from "@/lib/rate-limit";
import { deleteFile, putFile } from "@/lib/storage";
import { VENDOR_LIMITS } from "@/lib/vendors";

/**
 * Tải MỘT ảnh cho trang nhà cung cấp (cần đăng nhập). Ảnh được xoay đúng chiều, bỏ EXIF (vị trí GPS…)
 * và lưu hai cỡ WebP -lg (1800px) / -sm (720px) dưới vendor/{userId}/…, phát công khai qua /media.
 * Tạo VendorImage chưa gắn trang (vendorId = null); saveVendor gắn nó khi lưu.
 */
export async function POST(req: Request) {
  const lang = await getSiteLang();
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: msgIn(lang, "Đăng nhập để tải ảnh") }, { status: 401 });
  if (!hit(`vendor-image:${user.id}`, 60, 60 * 60_000)) {
    return Response.json({ error: msgIn(lang, "Bạn tải ảnh nhanh quá, thử lại sau ít phút") }, { status: 429 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: msgIn(lang, "Thiếu file ảnh") }, { status: 400 });
  if (!file.type.startsWith("image/")) return Response.json({ error: msgIn(lang, "Chỉ nhận file ảnh") }, { status: 400 });
  if (file.size > VENDOR_LIMITS.imageBytes) {
    return Response.json({ error: msgIn(lang, `Ảnh tối đa ${VENDOR_LIMITS.imageBytes / 1024 / 1024}MB`) }, { status: 413 });
  }

  let lg: Buffer, sm: Buffer, width: number, height: number;
  try {
    const base = sharp(Buffer.from(await file.arrayBuffer()), { failOn: "error" }).rotate();
    const [l, s] = await Promise.all([
      base.clone().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true }),
      base.clone().resize({ width: 720, height: 720, fit: "inside", withoutEnlargement: true }).webp({ quality: 76 }).toBuffer(),
    ]);
    lg = l.data;
    sm = s;
    width = l.info.width;
    height = l.info.height;
  } catch {
    return Response.json({ error: msgIn(lang, "Không đọc được ảnh. Hãy thử ảnh JPG hoặc PNG khác.") }, { status: 400 });
  }

  const key = `vendor/${user.id.toLowerCase()}/${randomBytes(8).toString("hex")}-lg.webp`;
  try {
    await Promise.all([putFile(key, lg), putFile(key.replace(/-lg\.webp$/, "-sm.webp"), sm)]);
  } catch (err) {
    console.error(err);
    return Response.json({ error: msgIn(lang, "Không lưu được ảnh, vui lòng thử lại") }, { status: 500 });
  }
  const image = await db.vendorImage.create({ data: { ownerId: user.id, key, width, height }, select: { id: true, key: true } });

  // Dọn ảnh tải lên mà không lưu trang (bỏ dở) sau một ngày
  void cleanupOrphans(user.id);
  return Response.json(image);
}

async function cleanupOrphans(userId: string) {
  try {
    const old = await db.vendorImage.findMany({
      where: { ownerId: userId, vendorId: null, createdAt: { lt: new Date(Date.now() - 86_400_000) } },
      select: { id: true, key: true },
      take: 50,
    });
    if (!old.length) return;
    await db.vendorImage.deleteMany({ where: { id: { in: old.map((i) => i.id) }, vendorId: null } });
    await Promise.all(old.flatMap((i) => [deleteFile(i.key), deleteFile(i.key.replace(/-lg\.webp$/, "-sm.webp"))])).catch(() => {});
  } catch (err) {
    console.error("vendor orphan cleanup:", err);
  }
}
