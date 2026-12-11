import { db } from "@/lib/db";
import type { VisitDTO } from "@/game/data/types";
import { vnDayStart } from "@/game/engine/rules";
import { GameError, handle, limit, requireGameUser, restaurantView, shortName, slotView, staffView } from "@/game/server/restaurant";

/** Xem quán hàng xóm (chế độ khách tham quan, chỉ đọc) */
export async function GET(_req: Request, ctx: RouteContext<"/api/nha-hang/tham/[id]">) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`visit:${user.id}`, 60);
    const { id } = await ctx.params;
    const host = await db.gameRestaurant.findUnique({ where: { id }, include: { user: { select: { name: true, blockedAt: true } } } });
    if (!host || host.user.blockedAt) throw new GameError("Không tìm thấy quán", 404);
    const now = new Date();
    const [slots, staff, mine] = await Promise.all([
      db.gameCookSlot.findMany({ where: { restaurantId: host.id } }),
      db.gameStaff.findMany({ where: { restaurantId: host.id }, orderBy: { id: "asc" } }),
      db.gameRestaurant.findUnique({ where: { userId: user.id }, select: { id: true } }),
    ]);
    const isSelf = host.userId === user.id;
    const helped = mine && !isSelf ? await db.gameVisitLog.count({ where: { visitorRestaurantId: mine.id, hostRestaurantId: host.id, createdAt: { gte: vnDayStart(now) } } }) : 1;
    const view = restaurantView(host);
    const dto: VisitDTO = {
      now: now.getTime(),
      restaurant: {
        id: view.id,
        name: view.name,
        level: view.level,
        popularity: view.popularity,
        gridSize: view.gridSize,
        wallTheme: view.wallTheme,
        floorTheme: view.floorTheme,
        menuIds: view.menuIds,
        layout: view.layout,
      },
      owner: shortName(host.user.name),
      // Chỉ cho xem món trên quầy và bếp đang nấu, không lộ gì khác
      cookSlots: slots.map(slotView),
      staff: staff.map(staffView),
      canHelp: !isSelf && !!mine && helped === 0,
      isSelf,
    };
    return Response.json(dto, { headers: { "Cache-Control": "private, no-store" } });
  });
}
