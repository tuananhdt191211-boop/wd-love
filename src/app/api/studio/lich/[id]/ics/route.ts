import { getCurrentUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { buildIcs, ICS_SELECT, icsFileName } from "@/lib/ics";
import { siteUrl } from "@/lib/site";

/**
 * Một lịch của Studio dưới dạng file .ics (chỉ chủ lịch): iPhone/iPad/Mac mở ra là hiện "Thêm vào Lịch",
 * Android mở bằng app Lịch (Samsung, Outlook…). Nút "Thêm vào lịch điện thoại" ở Lịch làm việc trỏ vào đây.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/studio/lich/[id]/ics">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Cần đăng nhập", { status: 401 });
  const { id } = await ctx.params;
  const b = await db.studioBooking.findFirst({ where: { id, profile: { userId: user.id } }, select: ICS_SELECT });
  if (!b) return new Response("Không tìm thấy lịch", { status: 404 });
  return new Response(buildIcs([b], { siteUrl: siteUrl() }), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // inline: Safari iOS mở thẳng bảng "Thêm vào Lịch" thay vì tải file về
      "Content-Disposition": `inline; filename="${icsFileName(b.title)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
