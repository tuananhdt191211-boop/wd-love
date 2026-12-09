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

/**
 * "Nổi bật tuần" của Cộng đồng: điểm = 3 × lượt thích + 2 × bình luận (chưa bị ẩn) trong 7 ngày gần nhất.
 * Bài có điểm đứng trước theo điểm, sau đó tới bài nhiều thích nhất rồi bài mới. Cache 15 phút
 * (không cần tức thì), vẫn bị xóa theo FEED_TAG khi có bài mới/ẩn bài.
 */
export async function getFeedTrending({ kind, role, topic, cursor }: FeedFilter) {
  "use cache";
  cacheTag(FEED_TAG);
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  const take = COMMUNITY_LIMITS.perPage;
  const where = { ...PUBLIC_POST, kind, ...(role && { role }), ...(topic && { topic }) };
  const since = new Date(Date.now() - 7 * 86_400_000);
  const [likes, comments, candidates] = await Promise.all([
    db.feedLike.groupBy({ by: ["postId"], where: { createdAt: { gte: since }, post: where }, _count: { _all: true } }),
    db.feedComment.groupBy({ by: ["postId"], where: { createdAt: { gte: since }, hiddenAt: null, post: where }, _count: { _all: true } }),
    db.feedPost.findMany({ where, select: { id: true, likeCount: true, createdAt: true }, orderBy: [{ likeCount: "desc" }, { createdAt: "desc" }], take: 1000 }),
  ]);
  const score = new Map<string, number>();
  const weekLikes = new Map<string, number>();
  for (const r of likes) {
    score.set(r.postId, (score.get(r.postId) ?? 0) + 3 * r._count._all);
    weekLikes.set(r.postId, r._count._all);
  }
  for (const r of comments) score.set(r.postId, (score.get(r.postId) ?? 0) + 2 * r._count._all);
  const ordered = candidates
    .sort((a, b) => (score.get(b.id) ?? 0) - (score.get(a.id) ?? 0) || b.likeCount - a.likeCount || b.createdAt.getTime() - a.createdAt.getTime())
    .map((c) => c.id);
  const start = cursor ? ordered.indexOf(cursor) + 1 : 0;
  const ids = ordered.slice(start, start + take);
  const rows = await db.feedPost.findMany({ where: { id: { in: ids } }, select: POST_SELECT });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const posts = ids.map((id) => byId.get(id)).filter((p) => !!p);
  return {
    posts,
    nextCursor: start + take < ordered.length ? (ids.at(-1) ?? null) : null,
    weekLikes: Object.fromEntries(ids.map((id) => [id, weekLikes.get(id) ?? 0])),
  };
}
