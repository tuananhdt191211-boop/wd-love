import { msgIn } from "@/lib/site-messages";
import { getSiteLang } from "@/lib/site-lang-server";
import { db } from "@/lib/db";
import { readVisitorId } from "@/lib/studio-access";

/** Trạng thái đơn mở khóa của chính trình duyệt này (cookie `vid`): trang mã QR hỏi định kỳ. */
export async function GET(_req: Request, ctx: RouteContext<"/api/studio/don/[code]">) {
  const lang = await getSiteLang();
  const vid = await readVisitorId();
  if (!vid) return Response.json({ error: msgIn(lang, "Không tìm thấy đơn") }, { status: 404 });
  const { code } = await ctx.params;
  const order = await db.studioOrder.findFirst({ where: { code, visitorId: vid }, select: { status: true, paidAmount: true } });
  if (!order) return Response.json({ error: msgIn(lang, "Không tìm thấy đơn") }, { status: 404 });
  return Response.json(order, { headers: { "Cache-Control": "no-store" } });
}
