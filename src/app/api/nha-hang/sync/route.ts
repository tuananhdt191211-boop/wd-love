import { z } from "zod";
import { RECIPES } from "@/game/data/recipes";
import { popularityCap, pileUid } from "@/game/engine/rules";
import { GameError, handle, json, limit, liveState, parseLayout, progress, readJson, requireGameUser, withRestaurant } from "@/game/server/restaurant";

const schema = z.object({
  served: z.array(z.object({ recipeId: z.string().max(40), count: z.number().int().min(0).max(500) })).max(20),
  angryCount: z.number().int().min(0).max(200),
  energy: z.array(z.object({ staffId: z.string().max(40), spent: z.number().int().min(0).max(1000) })).max(20),
});

/**
 * Gửi theo lô kết quả mô phỏng trên máy (mỗi ~10 giây): suất đã bán, khách bỏ về, năng lượng đã dùng.
 * Server chỉ tin những gì kiểm được: suất bán ≤ suất thật trên quầy và ≤ tốc độ phục vụ có thể theo thời gian,
 * năng lượng chỉ được trừ (không cộng), độ nổi tiếng không vượt trần theo cấp + trang trí.
 */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`sync:${user.id}`, 30);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) throw new GameError("Dữ liệu không hợp lệ");
    const body = parsed.data;
    const out = await withRestaurant(user.id, async (tx, r) => {
      const now = new Date();
      const elapsed = Math.max(1, (now.getTime() - r.lastTickAt.getTime()) / 1000);
      const staff = await tx.gameStaff.findMany({ where: { restaurantId: r.id } });
      const waiters = staff.filter((s) => s.role === "WAITER" && s.status === "WORKING").length;
      let budget = Math.ceil(elapsed / 2) * Math.max(1, waiters) + 4;

      let served = 0;
      let coins = 0;
      let exp = 0;
      const merged = new Map<string, number>();
      for (const s of body.served) merged.set(s.recipeId, (merged.get(s.recipeId) ?? 0) + s.count);
      for (const [recipeId, count] of merged) {
        const recipe = RECIPES[recipeId];
        if (!recipe || budget <= 0 || count <= 0) continue;
        const pile = await tx.gameCookSlot.findUnique({ where: { restaurantId_stoveUid: { restaurantId: r.id, stoveUid: pileUid(recipeId) } } });
        if (!pile) continue;
        const take = Math.min(count, pile.servingsLeft, budget);
        if (take <= 0) continue;
        budget -= take;
        served += take;
        coins += take * recipe.sellCoins;
        exp += take * recipe.expReward;
        if (take >= pile.servingsLeft) await tx.gameCookSlot.delete({ where: { id: pile.id } });
        else await tx.gameCookSlot.update({ where: { id: pile.id }, data: { servingsLeft: pile.servingsLeft - take } });
      }

      const angry = Math.min(body.angryCount, Math.ceil(elapsed / 5) + 3);
      const delta = Math.ceil(served / 4) - angry * 2;
      const cap = popularityCap(r.level, parseLayout(r.layout));
      const popularity = delta > 0 ? Math.max(r.popularity, Math.min(r.popularity + delta, cap)) : Math.max(0, r.popularity + delta);

      const maxSpent = Math.ceil(elapsed * 1.5) + 6;
      for (const e of body.energy) {
        const s = staff.find((x) => x.id === e.staffId && x.status === "WORKING");
        if (!s || e.spent <= 0) continue;
        await tx.gameStaff.update({ where: { id: s.id }, data: { energy: Math.max(0, s.energy - Math.min(e.spent, maxSpent)) } });
      }

      const p = progress(r, exp);
      await tx.gameRestaurant.update({
        where: { id: r.id },
        data: {
          coins: { increment: coins },
          exp: p.exp,
          level: p.level,
          gridSize: p.gridSize,
          popularity,
          lastTickAt: now,
          ...(p.layout ? { layout: json(p.layout) } : {}),
        },
      });
      return { ...(await liveState(tx, r.id)), credited: { served, coins, exp, angry }, levelUp: p.levelUp };
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
