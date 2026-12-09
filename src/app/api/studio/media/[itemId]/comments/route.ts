import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/dal";
import { ACCESS_ALBUM_SELECT, albumAccess } from "@/lib/studio-access";

export type StudioCommentDTO = {
  id: string;
  body: string;
  createdAt: string;
  hidden: boolean;
  author: { name: string; username: string | null };
};

/**
 * Bình luận của một tác phẩm, cho Lightbox. Ai xem được ảnh thì đọc được bình luận.
 * Chủ ảnh và admin thấy cả bình luận đã ẩn (để bỏ ẩn), người khác chỉ thấy bình luận hiện.
 */
export async function GET(_request: Request, context: RouteContext<"/api/studio/media/[itemId]/comments">) {
  const { itemId } = await context.params;
  const media = await db.studioMedia.findUnique({ where: { id: itemId }, select: { album: { select: ACCESS_ALBUM_SELECT } } });
  if (!media) return Response.json({ error: "Không tìm thấy" }, { status: 404 });

  const user = await getCurrentUser();
  const { canView, isOwner } = await albumAccess(media.album, user?.id ?? null);
  if (!canView) return Response.json({ error: "Không có quyền" }, { status: 403 });
  const canModerate = isOwner || user?.role === "ADMIN";

  const rows = await db.studioComment.findMany({
    where: { mediaId: itemId, ...(canModerate ? {} : { hiddenAt: null }), user: { blockedAt: null } },
    orderBy: { createdAt: "asc" },
    take: 200,
    select: {
      id: true,
      body: true,
      createdAt: true,
      hiddenAt: true,
      user: { select: { name: true, creatorProfile: { select: { username: true, displayName: true, isPublic: true } } } },
    },
  });

  const comments: StudioCommentDTO[] = rows.map((c) => ({
    id: c.id,
    body: c.body,
    createdAt: c.createdAt.toISOString(),
    hidden: !!c.hiddenAt,
    author: {
      name: c.user.creatorProfile?.displayName ?? c.user.name ?? "Thành viên",
      username: c.user.creatorProfile?.isPublic ? c.user.creatorProfile.username : null,
    },
  }));

  return Response.json({ comments, loggedIn: !!user, canModerate }, { headers: { "Cache-Control": "private, no-store" } });
}
