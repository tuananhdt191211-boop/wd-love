import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { BLOG_LIMITS, BLOG_TAG, blogPostTag, type BlogCategory } from "./blog";

/**
 * Đọc công khai của Blog ("use cache"). Chỉ bài PUBLISHED của người chưa bị khóa.
 * Mọi thay đổi ảnh hưởng tới danh sách gọi updateTag(BLOG_TAG), tới một bài gọi updateTag(blogPostTag(slug)).
 * Phần phụ thuộc người xem (đã thích chưa, bình luận) đọc ngoài cache, trong <Suspense>.
 */

const PUBLIC = { status: "PUBLISHED", author: { blockedAt: null } } as const;

const CARD = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  category: true,
  coverKey: true,
  likeCount: true,
  commentCount: true,
  publishedAt: true,
  body: true,
  author: { select: { name: true } },
} as const;

export async function getBlogList(category: BlogCategory | null, page: number) {
  "use cache";
  cacheTag(BLOG_TAG);
  const where = { ...PUBLIC, ...(category && { category }) };
  const take = BLOG_LIMITS.perPage;
  const [rows, total] = await Promise.all([
    db.blogPost.findMany({ where, select: CARD, orderBy: { publishedAt: "desc" }, skip: (page - 1) * take, take: take + 1 }),
    db.blogPost.count({ where }),
  ]);
  // Thân bài chỉ để tính thời gian đọc; không gửi cả bài xuống thẻ
  const posts = rows.slice(0, take).map(({ body, ...p }) => ({ ...p, words: body.split(/\s+/).filter(Boolean).length }));
  return { posts, hasMore: rows.length > take, total };
}

/**
 * Đầu trang /blog: bài nổi bật + "Được thích nhiều tuần này".
 * Điểm tuần = 3 × lượt thích + 2 × bình luận (chưa ẩn) trong 7 ngày. Tuần vắng thì bài nổi bật lấy bài nhiều
 * tương tác nhất 60 ngày như trước. Cache theo BLOG_TAG, tự tính lại tối đa 15 phút/lần.
 */
export async function getBlogWeekly() {
  "use cache";
  cacheTag(BLOG_TAG);
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });
  const since = new Date(Date.now() - 7 * 86_400_000);
  const [likes, comments] = await Promise.all([
    db.blogLike.groupBy({ by: ["postId"], where: { createdAt: { gte: since }, post: PUBLIC }, _count: { _all: true } }),
    db.blogComment.groupBy({ by: ["postId"], where: { createdAt: { gte: since }, hiddenAt: null, post: PUBLIC }, _count: { _all: true } }),
  ]);
  const score = new Map<string, number>();
  const weekLikes = new Map<string, number>();
  for (const r of likes) {
    score.set(r.postId, (score.get(r.postId) ?? 0) + 3 * r._count._all);
    weekLikes.set(r.postId, r._count._all);
  }
  for (const r of comments) score.set(r.postId, (score.get(r.postId) ?? 0) + 2 * r._count._all);
  const topIds = [...score].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => id);
  const rows = topIds.length ? await db.blogPost.findMany({ where: { ...PUBLIC, id: { in: topIds } }, select: CARD }) : [];
  const byId = new Map(rows.map((r) => [r.id, r]));
  const withWords = ({ body, ...p }: (typeof rows)[number]) => ({ ...p, words: body.split(/\s+/).filter(Boolean).length });
  const ranked = topIds
    .map((id) => byId.get(id))
    .filter((r) => !!r)
    .map((r) => ({ ...withWords(r), weekLikes: weekLikes.get(r.id) ?? 0 }));

  let featured: (typeof ranked)[number] | null = ranked[0] ?? null;
  if (!featured) {
    const old = await db.blogPost.findFirst({
      where: { ...PUBLIC, publishedAt: { gte: new Date(Date.now() - 60 * 86_400_000) } },
      select: CARD,
      orderBy: [{ likeCount: "desc" }, { commentCount: "desc" }, { publishedAt: "desc" }],
    });
    featured = old ? { ...withWords(old), weekLikes: 0 } : null;
  }
  return { featured, week: ranked.filter((p) => p.id !== featured?.id).slice(0, 4) };
}

export async function getPublishedPost(slug: string) {
  "use cache";
  cacheTag(BLOG_TAG, blogPostTag(slug));
  return db.blogPost.findFirst({
    where: { slug, ...PUBLIC },
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      body: true,
      category: true,
      coverKey: true,
      likeCount: true,
      commentCount: true,
      publishedAt: true,
      updatedAt: true,
      authorId: true,
      author: { select: { name: true, creatorProfile: { select: { username: true, isPublic: true } } } },
    },
  });
}

/** Bài cùng chủ đề để đọc tiếp */
export async function getRelatedPosts(postId: string, category: string) {
  "use cache";
  cacheTag(BLOG_TAG);
  const rows = await db.blogPost.findMany({
    where: { ...PUBLIC, category, id: { not: postId } },
    select: CARD,
    orderBy: { publishedAt: "desc" },
    take: 3,
  });
  return rows.map(({ body, ...p }) => ({ ...p, words: body.split(/\s+/).filter(Boolean).length }));
}

export type BlogCard = Awaited<ReturnType<typeof getBlogList>>["posts"][number];
