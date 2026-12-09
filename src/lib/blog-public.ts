import "server-only";
import { cacheTag } from "next/cache";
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

/** Bài nổi bật cho đầu trang /blog: nhiều tương tác nhất trong 60 ngày */
export async function getBlogFeatured() {
  "use cache";
  cacheTag(BLOG_TAG);
  const since = new Date(Date.now() - 60 * 86_400_000);
  const rows = await db.blogPost.findMany({
    where: { ...PUBLIC, publishedAt: { gte: since } },
    select: CARD,
    orderBy: [{ likeCount: "desc" }, { commentCount: "desc" }, { publishedAt: "desc" }],
    take: 1,
  });
  return rows.map(({ body, ...p }) => ({ ...p, words: body.split(/\s+/).filter(Boolean).length }))[0] ?? null;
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
