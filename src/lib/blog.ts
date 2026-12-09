/**
 * Blog cộng đồng: hằng số và tiện ích dùng chung cho server và trang.
 * Bài viết hiện công khai khi status = PUBLISHED (admin duyệt); mọi chỗ đọc công khai nằm trong blog-public.ts.
 */

export const BLOG_CATEGORIES = [
  { value: "kinh-nghiem", label: "Kinh nghiệm cưới" },
  { value: "chuan-bi", label: "Chuẩn bị & checklist" },
  { value: "phong-tuc", label: "Phong tục" },
  { value: "trang-phuc", label: "Áo cưới & trang phục" },
  { value: "dia-diem", label: "Địa điểm & tiệc" },
  { value: "chup-anh", label: "Chụp ảnh cưới" },
  { value: "cau-chuyen", label: "Câu chuyện tình yêu" },
  { value: "hoi-dap", label: "Hỏi đáp" },
] as const;

export type BlogCategory = (typeof BLOG_CATEGORIES)[number]["value"];

export function isBlogCategory(v: unknown): v is BlogCategory {
  return BLOG_CATEGORIES.some((c) => c.value === v);
}

export function blogCategoryLabel(v: string) {
  return BLOG_CATEGORIES.find((c) => c.value === v)?.label ?? "Khác";
}

export const BLOG_LIMITS = {
  title: [8, 140] as const,
  excerpt: [20, 280] as const,
  body: [80, 30_000] as const,
  comment: 1000,
  /** Bài gửi mỗi ngày của một người (chống spam) */
  postsPerDay: 5,
  /** Ảnh tải lên cho bài viết */
  imageBytes: 12 * 1024 * 1024,
  perPage: 12,
};

/** Tag cache: danh sách bài và từng bài */
export const BLOG_TAG = "blog";
export const blogPostTag = (slug: string) => `blog:${slug}`;

/** Ảnh blog lưu dưới blog/{userId}/{tên}-lg.webp; bản nhỏ cùng tên đuôi -sm */
export const BLOG_KEY_RE = /^blog\/[a-z0-9]+\/[a-z0-9]+-(lg|sm)\.webp$/;

export function blogImageUrl(key: string, size: "lg" | "sm" = "lg") {
  return `/media/${size === "lg" ? key : key.replace(/-lg\.webp$/, "-sm.webp")}`;
}

/** Thời gian đọc ước lượng: ~220 từ/phút, tối thiểu 1 phút */
export function readingMinutes(body: string) {
  const words = body.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function formatBlogDate(d: Date | string) {
  return new Intl.DateTimeFormat("vi-VN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(d));
}
