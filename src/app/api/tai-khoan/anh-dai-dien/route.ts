import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { AVATAR_KEY_RE, AVATAR_MAX_BYTES, userAvatarUrl } from "@/lib/avatar";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/dal";
import { hit } from "@/lib/rate-limit";
import { deleteFile, putFile } from "@/lib/storage";

/**
 * Ảnh đại diện tài khoản (mọi người dùng, không cần Studio). Ảnh được xoay đúng chiều, bỏ EXIF,
 * cắt vuông 320px WebP và lưu ở avatar/{userId}/{ngẫu nhiên}.webp (công khai qua /media, khóa mới
 * mỗi lần nên cache immutable không giữ ảnh cũ). Ảnh cũ bị xóa sau khi lưu ảnh mới.
 * Bình luận đọc avatar theo từng người xem (không "use cache"), nên không cần revalidate.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Đăng nhập để đổi ảnh" }, { status: 401 });
  if (!hit(`avatar:${user.id}`, 10, 60 * 60_000)) {
    return Response.json({ error: "Bạn đổi ảnh nhiều quá, thử lại sau một giờ nhé" }, { status: 429 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Thiếu file ảnh" }, { status: 400 });
  if (!file.type.startsWith("image/")) return Response.json({ error: "Chỉ nhận file ảnh" }, { status: 400 });
  if (file.size > AVATAR_MAX_BYTES) return Response.json({ error: `Ảnh tối đa ${AVATAR_MAX_BYTES / 1024 / 1024}MB` }, { status: 413 });

  let data: Buffer;
  try {
    data = await sharp(Buffer.from(await file.arrayBuffer()), { failOn: "error" })
      .rotate()
      .resize(320, 320, { fit: "cover", position: sharp.strategy.attention })
      .webp({ quality: 84 })
      .toBuffer();
  } catch {
    return Response.json({ error: "Không đọc được ảnh. Hãy thử ảnh JPG hoặc PNG khác." }, { status: 400 });
  }

  const key = `avatar/${user.id.toLowerCase()}/${randomBytes(8).toString("hex")}.webp`;
  try {
    await putFile(key, data);
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Không lưu được ảnh, vui lòng thử lại" }, { status: 500 });
  }
  const old = await db.user.findUnique({ where: { id: user.id }, select: { avatarKey: true } });
  await db.user.update({ where: { id: user.id }, data: { avatarKey: key } });
  if (old?.avatarKey && AVATAR_KEY_RE.test(old.avatarKey)) await deleteFile(old.avatarKey).catch(() => {});
  return Response.json({ url: userAvatarUrl(key) });
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Đăng nhập để đổi ảnh" }, { status: 401 });
  const old = await db.user.findUnique({ where: { id: user.id }, select: { avatarKey: true } });
  await db.user.update({ where: { id: user.id }, data: { avatarKey: null } });
  if (old?.avatarKey && AVATAR_KEY_RE.test(old.avatarKey)) await deleteFile(old.avatarKey).catch(() => {});
  return Response.json({ ok: true });
}
