import { db } from "@/lib/db";
import { buildIcs, ICS_SELECT } from "@/lib/ics";
import { hit } from "@/lib/rate-limit";
import { siteUrl } from "@/lib/site";

const TOKEN_RE = /^[A-Za-z0-9_-]{32,64}$/;
const DAY = 86_400_000;

/**
 * Link đăng ký Lịch làm việc (webcal://…/api/lich/{token}.ics): Lịch iPhone, Google Lịch (Android) và Outlook
 * tự tải lại định kỳ, nên lịch mới / đổi giờ / hủy tự hiện trên điện thoại. App lịch không gửi cookie,
 * nên quyền xem là khóa bí mật `CreatorProfile.calendarToken` (đổi khóa ở trang Lịch = link cũ ngừng chạy).
 * Gồm lịch đã xác nhận, đã xong, bận riêng và yêu cầu đang chờ (đánh dấu ⏳); lịch đã hủy biến mất ở lần tải sau.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/lich/[token]">) {
  const token = (await ctx.params).token.replace(/\.ics$/, "");
  if (!TOKEN_RE.test(token)) return new Response("Không tìm thấy", { status: 404 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
  if (!hit(`lich-feed:${ip}`, 120, 10 * 60_000)) return new Response("Thử lại sau", { status: 429 });

  const profile = await db.creatorProfile.findUnique({
    where: { calendarToken: token },
    select: { id: true, displayName: true, user: { select: { blockedAt: true } } },
  });
  if (!profile || profile.user.blockedAt) return new Response("Không tìm thấy", { status: 404 });

  const now = Date.now();
  const bookings = await db.studioBooking.findMany({
    where: {
      profileId: profile.id,
      status: { not: "CANCELLED" },
      endAt: { gt: new Date(now - 90 * DAY) },
      startAt: { lt: new Date(now + 400 * DAY) },
    },
    select: ICS_SELECT,
    orderBy: { startAt: "asc" },
    take: 1000,
  });
  return new Response(buildIcs(bookings, { siteUrl: siteUrl(), name: `Lịch làm việc · ${profile.displayName}`, refreshHours: 1 }), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="lich-lam-viec.ics"',
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
