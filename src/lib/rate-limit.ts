import "server-only";
import { headers } from "next/headers";

/**
 * Giới hạn số lần thử trong một khoảng thời gian, lưu trong bộ nhớ của tiến trình.
 * Đủ cho một server; chạy nhiều server thì chuyển sang Redis/Postgres.
 */
const hits = new Map<string, number[]>();

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Ghi một lần thử cho `key`; trả về false nếu đã vượt `limit` lần trong `windowMs`. */
export function hit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 10_000) {
    // Dọn bớt khóa cũ để bộ nhớ không phình mãi
    for (const [k, v] of hits) if (v.every((t) => now - t >= windowMs)) hits.delete(k);
  }
  return recent.length <= limit;
}

export function reset(key: string) {
  hits.delete(key);
}
