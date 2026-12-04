import { randomBytes } from "node:crypto";

/** "Tuấn Anh" -> "tuan-anh" (bỏ dấu tiếng Việt) */
export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/** "tuan-va-lan-x7k2": thêm đuôi ngẫu nhiên để tránh trùng và khó đoán */
export function weddingSlug(groomName: string, brideName: string) {
  const base = slugify(`${groomName} va ${brideName}`) || "thiep";
  return `${base}-${randomBytes(3).toString("hex")}`;
}
