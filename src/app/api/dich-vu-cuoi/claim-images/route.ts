import { msgIn } from "@/lib/site-messages";
import { getSiteLang } from "@/lib/site-lang-server";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { getCurrentUser } from "@/lib/dal";
import { hit } from "@/lib/rate-limit";
import { putFile } from "@/lib/storage";
import { VENDOR_LIMITS } from "@/lib/vendors";

/**
 * Tải MỘT ảnh chứng minh khi nhận quản lý trang (giấy phép kinh doanh, ảnh biển hiệu, ảnh quản trị Fanpage…).
 * Cần đăng nhập, tối đa 10 ảnh/giờ. Ảnh được xoay đúng chiều, bỏ EXIF, nén WebP 1600px và lưu ở
 * claim/{userId}/… (riêng tư: /media trả 403, chỉ admin xem qua /api/admin/claim-images).
 * Trả về khóa ảnh; form gửi kèm khóa trong yêu cầu, server action chỉ nhận khóa thuộc đúng người gửi.
 */
export async function POST(req: Request) {
  const lang = await getSiteLang();
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: msgIn(lang, "Đăng nhập để tải ảnh") }, { status: 401 });
  if (!hit(`claim-image:${user.id}`, 10, 60 * 60_000)) {
    return Response.json({ error: msgIn(lang, "Bạn đã tải 10 ảnh trong một giờ, thử lại sau nhé") }, { status: 429 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: msgIn(lang, "Thiếu file ảnh") }, { status: 400 });
  if (!file.type.startsWith("image/")) return Response.json({ error: msgIn(lang, "Chỉ nhận file ảnh") }, { status: 400 });
  if (file.size > VENDOR_LIMITS.imageBytes) {
    return Response.json({ error: msgIn(lang, `Ảnh tối đa ${VENDOR_LIMITS.imageBytes / 1024 / 1024}MB`) }, { status: 413 });
  }

  let data: Buffer;
  try {
    data = await sharp(Buffer.from(await file.arrayBuffer()), { failOn: "error" })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return Response.json({ error: msgIn(lang, "Không đọc được ảnh. Hãy thử ảnh JPG hoặc PNG khác.") }, { status: 400 });
  }

  const key = `claim/${user.id.toLowerCase()}/${randomBytes(8).toString("hex")}.webp`;
  try {
    await putFile(key, data);
  } catch (err) {
    console.error(err);
    return Response.json({ error: msgIn(lang, "Không lưu được ảnh, vui lòng thử lại") }, { status: 500 });
  }
  return Response.json({ key });
}
