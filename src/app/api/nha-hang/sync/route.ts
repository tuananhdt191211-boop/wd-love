import { z } from "zod";
import { RECIPES, dishExp, sellPrice } from "@/game/data/recipes";
import { hasRestArea, parseMastery, pileUid, popularityCap } from "@/game/engine/rules";
import { GameError, handle, limit, liveState, parseLayout, progress, readJson, requireGameUser, withRestaurant } from "@/game/server/restaurant";

const schema = z.object({
  served: z.array(z.object({ recipeId: z.string().max(40), count: z.number().int().min(0).max(500) })).max(20),
  angryCount: z.number().int().min(0).max(200),
  energy: z.array(z.object({ staffId: z.string().max(40), spent: z.number().int().min(0).max(1000) })).max(20),
  rested: z.array(z.object({ staffId: z.string().max(40), count: z.number().int().min(0).max(50) })).max(20).default([]),
});

/** Năng lượng hồi sau một lượt vào WC / ghế nghỉ */
const REST_GAIN = 35;

/**
 * Gửi theo lô kết quả mô phỏng trên máy (mỗi ~10 giây): suất đã bán, khách bỏ về, năng lượng đã dùng.
 * Server chỉ tin những gì kiểm được: suất bán ≤ suất thật trên quầy và ≤ tốc độ phục vụ có thể theo thời gian,
 * năng lượng chỉ được trừ, trừ lượt nghỉ ở WC / ghế nghỉ (+35, cần quán có chỗ nghỉ và người đó đang mệt),
 * độ nổi tiếng không vượt trần theo cấp + trang trí. Giá bán theo cấp món.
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
      const mastery = parseMastery(r.dishMastery);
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
        coins += take * sellPrice(recipe, mastery[recipe.id] ?? 0);
        exp += take * dishExp(recipe, mastery[recipe.id] ?? 0);
        if (take >= pile.servingsLeft) await tx.gameCookSlot.delete({ where: { id: pile.id } });
        else await tx.gameCookSlot.update({ where: { id: pile.id }, data: { servingsLeft: pile.servingsLeft - take } });
      }

      const angry = Math.min(body.angryCount, Math.ceil(elapsed / 5) + 3);
      const delta = Math.ceil(served / 4) - angry * 2;
      const cap = popularityCap(r.level, parseLayout(r.layout));
      const popularity = delta > 0 ? Math.max(r.popularity, Math.min(r.popularity + delta, cap)) : Math.max(0, r.popularity + delta);

      const maxSpent = Math.ceil(elapsed * 1.5) + 6;
      const canRest = hasRestArea(parseLayout(r.layout));
      const spent = new Map(body.energy.map((e) => [e.staffId, e.spent]));
      const rests = new Map(body.rested.map((e) => [e.staffId, e.count]));
      for (const s of staff) {
        if (s.status !== "WORKING") continue;
        const use = Math.min(spent.get(s.id) ?? 0, maxSpent);
        const left = Math.max(0, s.energy - use);
        // Chỉ người đã mệt (< 20, chừa sai số) mới đi nghỉ; mỗi lô tối đa một lượt có hiệu lực
        const gain = canRest && (rests.get(s.id) ?? 0) > 0 && left < 25 ? REST_GAIN : 0;
        if (!use && !gain) continue;
        await tx.gameStaff.update({ where: { id: s.id }, data: { energy: Math.min(100, left + gain) } });
      }

      const p = progress(r, exp, now);
      await tx.gameRestaurant.update({
        where: { id: r.id },
        data: { coins: { increment: coins }, popularity, lastTickAt: now, ...p.data },
      });
      return { ...(await liveState(tx, r.id)), credited: { served, coins, exp, angry }, levelUp: p.levelUp };
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
