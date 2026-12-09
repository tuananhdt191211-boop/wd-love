import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/dal";
import { GUEST_TOKEN_RE } from "@/lib/guests";
import { clientIp, hit } from "@/lib/rate-limit";

// Không chặn "zalo": khách mở thiệp trong trình duyệt của Zalo là chuyện thường. Trình xem trước link
// (Zalo, Facebook) không chạy JS nên không gọi tới đây.
const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|headless|lighthouse/i;

/**
 * Khách mở link riêng (?k=): GuestBeacon gọi một lần mỗi phiên sau khi trang hiện ra.
 * Đếm lượt mở, lưu lần đầu / lần cuối. Bỏ qua chủ thiệp tự mở thử link của khách.
 */
export async function POST(req: Request) {
  const done = () => new Response(null, { status: 204 });
  if (BOT_RE.test(req.headers.get("user-agent") ?? "")) return done();
  const body = (await req.json().catch(() => null)) as { k?: unknown } | null;
  const token = typeof body?.k === "string" ? body.k : "";
  if (!GUEST_TOKEN_RE.test(token)) return done();
  if (!hit(`guest-open:${await clientIp()}`, 60, 10 * 60_000)) return done();

  const guest = await db.guest.findUnique({
    where: { token },
    select: { id: true, openedAt: true, wedding: { select: { ownerId: true, hiddenAt: true } } },
  });
  if (!guest || guest.wedding.hiddenAt) return done();
  const me = await getCurrentUser();
  if (me?.id === guest.wedding.ownerId) return done();

  const now = new Date();
  await db.guest.update({
    where: { id: guest.id },
    data: { openCount: { increment: 1 }, lastOpenAt: now, ...(guest.openedAt ? {} : { openedAt: now }) },
  });
  return done();
}
