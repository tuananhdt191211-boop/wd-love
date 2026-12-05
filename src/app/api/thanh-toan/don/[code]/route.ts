import { getCurrentUser } from "@/lib/dal";
import { db } from "@/lib/db";

/** Trạng thái một đơn của chính người đang đăng nhập: trang mã QR hỏi định kỳ để tự chuyển sang "đã thanh toán". */
export async function GET(_req: Request, ctx: RouteContext<"/api/thanh-toan/don/[code]">) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Chưa đăng nhập" }, { status: 401 });
  const { code } = await ctx.params;
  const order = await db.order.findFirst({ where: { code, userId: user.id }, select: { status: true, paidAmount: true } });
  if (!order) return Response.json({ error: "Không tìm thấy đơn" }, { status: 404 });
  return Response.json(order, { headers: { "Cache-Control": "no-store" } });
}
