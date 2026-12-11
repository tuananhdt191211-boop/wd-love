import { db } from "@/lib/db";
import { VISIT_REWARD } from "@/game/data/levels";
import { vnDayStart } from "@/game/engine/rules";
import { GameError, handle, limit, liveState, requireGameUser, withRestaurant } from "@/game/server/restaurant";

/** "Phụ quán & Dọn bàn": mỗi quán 1 lần/ngày; người giúp +35 vàng, chủ quán +25 vàng */
export async function POST(_req: Request, ctx: RouteContext<"/api/nha-hang/tham/[id]/giup">) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`help:${user.id}`, 20);
    const { id } = await ctx.params;
    const host = await db.gameRestaurant.findUnique({ where: { id }, select: { id: true, userId: true, user: { select: { blockedAt: true } } } });
    if (!host || host.user.blockedAt) throw new GameError("Không tìm thấy quán", 404);
    if (host.userId === user.id) throw new GameError("Đây là quán của bạn");
    const out = await withRestaurant(user.id, async (tx, mine) => {
      const now = new Date();
      const done = await tx.gameVisitLog.count({
        where: { visitorRestaurantId: mine.id, hostRestaurantId: host.id, action: "CLEAN", createdAt: { gte: vnDayStart(now) } },
      });
      if (done) throw new GameError("Hôm nay bạn đã phụ quán này rồi");
      await tx.gameVisitLog.create({ data: { visitorRestaurantId: mine.id, hostRestaurantId: host.id, action: "CLEAN", rewardCoins: VISIT_REWARD.visitor } });
      await tx.gameRestaurant.update({ where: { id: mine.id }, data: { coins: { increment: VISIT_REWARD.visitor } } });
      await tx.gameRestaurant.update({ where: { id: host.id }, data: { coins: { increment: VISIT_REWARD.host } } });
      return liveState(tx, mine.id);
    });
    return Response.json({ ...out, reward: VISIT_REWARD.visitor, now: Date.now() });
  });
}
