/** "3 phút trước" / "3 min ago": thời gian tương đối cho bình luận, bài đăng (dùng ở client, theo nút VI / EN) */
export function timeAgo(iso: string | Date, lang: "vi" | "en" = "vi") {
  const d = new Date(iso);
  const s = (Date.now() - d.getTime()) / 1000;
  const en = lang === "en";
  if (s < 60) return en ? "just now" : "vừa xong";
  if (s < 3600) return en ? `${Math.floor(s / 60)} min ago` : `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return en ? `${Math.floor(s / 3600)} h ago` : `${Math.floor(s / 3600)} giờ trước`;
  if (s < 30 * 86400) {
    const n = Math.floor(s / 86400);
    return en ? `${n} day${n === 1 ? "" : "s"} ago` : `${n} ngày trước`;
  }
  return d.toLocaleDateString(en ? "en-US" : "vi-VN");
}
