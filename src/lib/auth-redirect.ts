/**
 * Đích chuyển hướng sau đăng nhập. Dùng được ở server lẫn proxy (không import gì của server).
 *
 * Quy tắc phân quyền:
 * - USER  -> /quan-ly (không bao giờ được đưa vào /admin)
 * - ADMIN -> /admin (vẫn dùng được /quan-ly để tạo thiệp của chính mình)
 */

export type Role = "USER" | "ADMIN";

export function homeFor(role: Role) {
  return role === "ADMIN" ? "/admin" : "/quan-ly";
}

/**
 * Chỉ chấp nhận đường dẫn nội bộ ("/..."), chặn "//evil.com" và "/\evil.com"
 * (trình duyệt hiểu là link sang trang khác) để không thành lỗ hổng open redirect.
 */
export function safeNext(value: unknown, role: Role): string | null {
  if (typeof value !== "string" || value.length > 500) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  const path = value.split(/[?#]/)[0];
  // Không quay lại trang đăng nhập/đăng ký (tránh vòng lặp)
  if (["/dang-nhap", "/dang-ky", "/admin/dang-nhap"].includes(path)) return null;
  if (path === "/admin" || path.startsWith("/admin/")) return role === "ADMIN" ? value : null;
  return value;
}

/** Đích sau khi đăng nhập: trang người dùng định vào (nếu hợp lệ), không thì trang chính theo quyền. */
export function afterLogin(role: Role, next: unknown) {
  return safeNext(next, role) ?? homeFor(role);
}
