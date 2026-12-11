import { AVATAR_MAX_BYTES, userAvatarUrl } from "@/lib/avatar";
import { clearAvatar, processAvatar, setAvatar } from "@/lib/avatar-sync";
import { getCurrentUser } from "@/lib/dal";
import { hit } from "@/lib/rate-limit";
import { getSiteLang } from "@/lib/site-lang-server";
import { both, msgIn } from "@/lib/site-messages";

async function fail(error: string, status: number) {
  return Response.json({ error: msgIn(await getSiteLang(), error) }, { status });
}

/**
 * Ảnh đại diện tài khoản (mọi người dùng, không cần Studio). Xử lý và lưu trong `setAvatar`
 * (src/lib/avatar-sync.ts): người có Studio được đổi luôn ảnh Studio, hai nơi luôn cùng một ảnh.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Đăng nhập để đổi ảnh", 401);
  if (!hit(`avatar:${user.id}`, 10, 60 * 60_000)) {
    return fail("Bạn đổi ảnh nhiều quá, thử lại sau một giờ nhé", 429);
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail("Thiếu file ảnh", 400);
  if (!file.type.startsWith("image/")) return fail("Chỉ nhận file ảnh", 400);
  if (file.size > AVATAR_MAX_BYTES) return fail(both(`Ảnh tối đa ${AVATAR_MAX_BYTES / 1024 / 1024}MB`, `Photos can be at most ${AVATAR_MAX_BYTES / 1024 / 1024}MB`), 413);

  let data: Buffer;
  try {
    data = await processAvatar(Buffer.from(await file.arrayBuffer()));
  } catch {
    return fail("Không đọc được ảnh. Hãy thử ảnh JPG hoặc PNG khác.", 400);
  }

  try {
    // Cùng một ảnh cho tài khoản và Studio (nếu có)
    const key = await setAvatar(user.id, data);
    return Response.json({ url: userAvatarUrl(key) });
  } catch (err) {
    console.error(err);
    return fail("Không lưu được ảnh, vui lòng thử lại", 500);
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return fail("Đăng nhập để đổi ảnh", 401);
  await clearAvatar(user.id);
  return Response.json({ ok: true });
}
