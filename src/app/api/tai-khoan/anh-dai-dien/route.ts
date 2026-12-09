import { AVATAR_MAX_BYTES, userAvatarUrl } from "@/lib/avatar";
import { clearAvatar, processAvatar, setAvatar } from "@/lib/avatar-sync";
import { getCurrentUser } from "@/lib/dal";
import { hit } from "@/lib/rate-limit";

/**
 * Ảnh đại diện tài khoản (mọi người dùng, không cần Studio). Xử lý và lưu trong `setAvatar`
 * (src/lib/avatar-sync.ts): người có Studio được đổi luôn ảnh Studio, hai nơi luôn cùng một ảnh.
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
    data = await processAvatar(Buffer.from(await file.arrayBuffer()));
  } catch {
    return Response.json({ error: "Không đọc được ảnh. Hãy thử ảnh JPG hoặc PNG khác." }, { status: 400 });
  }

  try {
    // Cùng một ảnh cho tài khoản và Studio (nếu có)
    const key = await setAvatar(user.id, data);
    return Response.json({ url: userAvatarUrl(key) });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Không lưu được ảnh, vui lòng thử lại" }, { status: 500 });
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Đăng nhập để đổi ảnh" }, { status: 401 });
  await clearAvatar(user.id);
  return Response.json({ ok: true });
}
