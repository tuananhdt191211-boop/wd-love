import { popularityCap, vnDayStart } from "@/game/engine/rules";
import { GameError, handle, limit, liveState, parseLayout, requireGameUser, withRestaurant } from "@/game/server/restaurant";

/** Hộp quà bí mật: 1 lần mỗi ngày (giờ Việt Nam), 80–200 vàng hoặc +5 độ nổi tiếng */
export async function POST() {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`daily:${user.id}`, 10);
    const out = await withRestaurant(user.id, async (tx, r) => {
      const now = new Date();
      if (r.lastDailyAt && r.lastDailyAt >= vnDayStart(now)) throw new GameError("Hôm nay đã mở quà rồi, mai quay lại nhé");
      const cap = Math.max(r.popularity, popularityCap(r.level, parseLayout(r.layout)));
      const star = Math.random() < 0.3 && r.popularity < cap;
      const reward = star ? { kind: "popularity" as const, amount: Math.min(5, cap - r.popularity) } : { kind: "coins" as const, amount: 80 + Math.floor(Math.random() * 121) };
      await tx.gameRestaurant.update({
        where: { id: r.id },
        data: { lastDailyAt: now, ...(reward.kind === "coins" ? { coins: { increment: reward.amount } } : { popularity: { increment: reward.amount } }) },
      });
      return { ...(await liveState(tx, r.id)), reward };
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
