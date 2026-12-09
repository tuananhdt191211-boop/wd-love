import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { CreatorRole, FeedKind } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { COMMUNITY_LIMITS, FEED_TAG, feedPostTag, type CommunityTopic } from "./community";

/**
 * Đọc công khai của Cộng đồng ("use cache"): bài chưa bị admin ẩn của người chưa bị khóa.
 * Mọi thay đổi ảnh hưởng tới bảng tin gọi updateTag(FEED_TAG), tới một bài gọi updateTag(feedPostTag(id)).
 * Phần phụ thuộc người xem (đã thích, bình luận, tab Đang theo dõi) nằm trong community-viewer.ts.
 */

export const PUBLIC_POST = { hiddenAt: null, author: { blockedAt: null } } as const;

export const POST_SELECT = {
  id: true,
  kind: true,
  title: true,
  body: true,
  topic: true,
  role: true,
  likeCount: true,
  commentCount: true,
  createdAt: true,
  editedAt: true,
  authorId: true,
  author: { select: { name: true } },
  profile: { select: { id: true, username: true, displayName: true, role: true, avatarKey: true, isPublic: true } },
  images: { select: { id: true, key: true, width: true, height: true, exif: true }, orderBy: { sortOrder: "asc" } },
} as const;

export type FeedFilter = { kind: FeedKind; role?: CreatorRole; topic?: CommunityTopic; cursor?: string };

export async function getFeedPage({ kind, role, topic, cursor }: FeedFilter) {
  "use cache";
  cacheTag(FEED_TAG);
  const take = COMMUNITY_LIMITS.perPage;
  const rows = await db.feedPost.findMany({
    where: { ...PUBLIC_POST, kind, ...(role && { role }), ...(topic && { topic }) },
    select: POST_SELECT,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: take + 1,
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
  });
  const posts = rows.slice(0, take);
  return { posts, nextCursor: rows.length > take ? (posts.at(-1)?.id ?? null) : null };
}

export async function getFeedPost(id: string) {
  "use cache";
  cacheTag(FEED_TAG, feedPostTag(id));
  return db.feedPost.findFirst({ where: { id, ...PUBLIC_POST }, select: POST_SELECT });
}

/** Cột bên: các Studio đăng nhiều tác phẩm nhất 30 ngày qua */
export async function getActiveCreators() {
  "use cache";
  cacheTag(FEED_TAG);
  cacheLife("hours");
  const since = new Date(Date.now() - 30 * 86_400_000);
  const groups = await db.feedPost.groupBy({
    by: ["profileId"],
    where: { ...PUBLIC_POST, kind: "WORK", profileId: { not: null }, createdAt: { gte: since } },
    _count: true,
    orderBy: { _count: { profileId: "desc" } },
    take: 12,
  });
  const ids = groups.flatMap((g) => (g.profileId ? [g.profileId] : []));
  if (!ids.length) return [];
  const profiles = await db.creatorProfile.findMany({
    where: { id: { in: ids }, isPublic: true, role: { not: "CLIENT" }, user: { blockedAt: null } },
    select: { id: true, username: true, displayName: true, role: true, avatarKey: true },
  });
  return ids.flatMap((id) => profiles.find((p) => p.id === id) ?? []).slice(0, 6);
}

export type FeedPostData = NonNullable<Awaited<ReturnType<typeof getFeedPost>>>;
