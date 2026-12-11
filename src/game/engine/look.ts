import type { HairStyle, StaffRole } from "../data/types";

/**
 * Diện mạo mặc định của nhân vật theo mã (không cần PixiJS): dùng chung cho bộ vẽ canvas
 * và ảnh xem trước SVG trong bảng tuỳ chỉnh, để hai bên luôn giống nhau.
 */

export const STAFF_SKINS = ["#f1c29b", "#e8b48a", "#f6d3b3", "#d39b72", "#fbe0c8"];
export const STAFF_HAIRS = ["#1c1917", "#3f2a1d", "#5b3a29", "#1e1b4b", "#7c2d12"];
export const HAIRS: HairStyle[] = ["short", "bob", "pony", "spiky", "bun", "curly"];

/** Băm FNV-1a (kiểu tóc, phụ kiện) */
export function fnv(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Băm ×31 (màu da, màu tóc nhân viên) */
export function seedOf(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export const defaultHairStyle = (seed: string, role: StaffRole | null): HairStyle => (role === "CHEF" ? "short" : HAIRS[fnv(seed) % HAIRS.length]);

export function staffBase(id: string) {
  const h = seedOf(id);
  return { skin: STAFF_SKINS[h % STAFF_SKINS.length], hair: STAFF_HAIRS[(h >>> 3) % STAFF_HAIRS.length] };
}
