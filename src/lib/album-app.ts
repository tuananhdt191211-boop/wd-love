import "server-only";
import { db } from "./db";

/**
 * "Album thành app": mỗi album có manifest riêng (tên + biểu tượng là ảnh đại diện của studio) để khách cài lên
 * màn hình chính. Không cần quyền xem album: manifest và biểu tượng chỉ lộ tên studio, ảnh đại diện, và tên album
 * khi album công khai (album PIN / riêng tư dùng tên chung).
 */
export async function albumAppInfo(albumId: string) {
  const a = await db.studioAlbum.findUnique({
    where: { id: albumId },
    select: {
      id: true,
      slug: true,
      title: true,
      visibility: true,
      profile: { select: { username: true, displayName: true, avatarKey: true, isPublic: true, user: { select: { blockedAt: true } } } },
    },
  });
  if (!a || a.profile.user.blockedAt) return null;
  const open = a.visibility === "PUBLIC" && a.profile.isPublic;
  return {
    id: a.id,
    path: `/studio/${a.profile.username}/${a.slug}`,
    name: open ? `${a.title} · ${a.profile.displayName}` : `Album ảnh · ${a.profile.displayName}`,
    shortName: (open ? a.title : a.profile.displayName).slice(0, 30),
    studio: a.profile.displayName,
    avatarKey: a.profile.avatarKey,
  };
}

export const albumAppManifestUrl = (albumId: string) => `/api/studio/album-app/${albumId}/manifest`;
export const albumAppIconUrl = (albumId: string, size: 180 | 192 | 512, maskable = false) =>
  `/api/studio/album-app/${albumId}/icon?s=${size}${maskable ? "&m=1" : ""}`;
