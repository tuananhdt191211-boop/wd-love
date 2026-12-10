import { msgIn } from "@/lib/site-messages";
import { getSiteLang } from "@/lib/site-lang-server";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { BLOG_LIMITS } from "@/lib/blog";
import { getCurrentUser } from "@/lib/dal";
import { hit } from "@/lib/rate-limit";
import { putFile } from "@/lib/storage";

/**
 * Tải MỘT ảnh cho bài blog (ảnh bìa hoặc ảnh trong bài). Cần đăng nhập.
 * Ảnh được xoay đúng chiều, bỏ EXIF (vị trí GPS…) và lưu hai cỡ WebP: -lg (1600px) và -sm (640px)
 * dưới blog/{userId}/…, phát công khai qua /media. Trả về key của bản -lg.
 */
export async function POST(req: Request) {
  const lang = await getSiteLang();
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: msgIn(lang, "Đăng nhập để tải ảnh") }, { status: 401 });
  if (!hit(`blog-image:${user.id}`, 40, 60 * 60_000)) {
    return Response.json({ error: msgIn(lang, "Bạn tải ảnh nhanh quá, thử lại sau ít phút") }, { status: 429 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: msgIn(lang, "Thiếu file ảnh") }, { status: 400 });
  if (!file.type.startsWith("image/")) return Response.json({ error: msgIn(lang, "Chỉ nhận file ảnh") }, { status: 400 });
  if (file.size > BLOG_LIMITS.imageBytes) {
    return Response.json({ error: msgIn(lang, `Ảnh tối đa ${BLOG_LIMITS.imageBytes / 1024 / 1024}MB`) }, { status: 413 });
  }

  let lg: Buffer, sm: Buffer;
  try {
    const base = sharp(Buffer.from(await file.arrayBuffer()), { failOn: "error" }).rotate();
    [lg, sm] = await Promise.all([
      base.clone().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer(),
      base.clone().resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true }).webp({ quality: 75 }).toBuffer(),
    ]);
  } catch {
    return Response.json({ error: msgIn(lang, "Không đọc được ảnh. Hãy thử ảnh JPG hoặc PNG khác.") }, { status: 400 });
  }

  const name = randomBytes(8).toString("hex");
  const key = `blog/${user.id.toLowerCase()}/${name}-lg.webp`;
  try {
    await Promise.all([putFile(key, lg), putFile(key.replace(/-lg\.webp$/, "-sm.webp"), sm)]);
  } catch (err) {
    console.error(err);
    return Response.json({ error: msgIn(lang, "Không lưu được ảnh, vui lòng thử lại") }, { status: 500 });
  }
  return Response.json({ key });
}
