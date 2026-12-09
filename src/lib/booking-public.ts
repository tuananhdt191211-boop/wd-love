import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { addDays, BOOKING_LIMITS, bookingTag, dayKey, dayStart, dayState, loadByDay } from "./booking";

/**
 * Lịch trống công khai của một Studio ("use cache", tag bookingTag(profileId)): chỉ trả về
 * danh sách ngày "kín" và "còn ít" trong BOOKING_LIMITS.publicDays ngày tới, không lộ thông tin lịch.
 * Mọi thay đổi lịch chiếm (xác nhận, hủy, khoảng bận, đổi sức chứa) gọi updateTag(bookingTag(profileId)).
 */
export async function getAvailability(profileId: string, capacity: number) {
  "use cache";
  cacheTag(bookingTag(profileId));
  cacheLife("hours");
  const today = dayKey(new Date());
  const until = addDays(today, BOOKING_LIMITS.publicDays);
  const rows = await db.studioBooking.findMany({
    where: {
      profileId,
      OR: [{ status: "CONFIRMED" }, { isBlock: true }],
      endAt: { gt: dayStart(today) },
      startAt: { lt: dayStart(until) },
    },
    select: { startAt: true, endAt: true, status: true, isBlock: true },
  });
  const full: string[] = [];
  const few: string[] = [];
  for (const [k, load] of loadByDay(rows)) {
    if (k < today || k >= until) continue;
    const s = dayState(load, capacity);
    if (s === "full") full.push(k);
    else if (s === "few") few.push(k);
  }
  return { today, until, full, few };
}
