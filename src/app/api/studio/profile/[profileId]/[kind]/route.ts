import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/dal";
import { getFile } from "@/lib/storage";

const FIELD = { avatar: "avatarKey", cover: "coverKey", watermark: "watermarkKey" } as const;

/**
 * Phát avatar / ảnh bìa của Studio. Studio công khai: ai cũng xem, cache được (URL có ?v= đổi theo file).
 * Studio đang ẩn, hoặc logo watermark: chỉ chủ xem, không cache.
 */
export async function GET(_request: Request, context: RouteContext<"/api/studio/profile/[profileId]/[kind]">) {
  const { profileId, kind } = await context.params;
  if (kind !== "avatar" && kind !== "cover" && kind !== "watermark") return new Response("Not Found", { status: 404 });

  const profile = await db.creatorProfile.findUnique({
    where: { id: profileId },
    select: { userId: true, isPublic: true, avatarKey: true, coverKey: true, watermarkKey: true, user: { select: { blockedAt: true } } },
  });
  const key = profile?.[FIELD[kind]];
  if (!profile || !key || profile.user.blockedAt) return new Response("Not Found", { status: 404 });

  const open = profile.isPublic && kind !== "watermark";
  if (!open) {
    const user = await getCurrentUser();
    if (user?.id !== profile.userId) return new Response("Not Found", { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }

  const data = await getFile(key);
  if (!data) return new Response("Not Found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": key.endsWith(".png") ? "image/png" : "image/webp",
      "Content-Length": String(data.length),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": open ? "public, max-age=86400, stale-while-revalidate=604800" : "private, no-store",
    },
  });
}
