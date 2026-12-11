import { z } from "zod";
import { COMMON_INGREDIENTS, RARE_INGREDIENTS } from "@/game/data/ingredients";
import { DISH_OF_DAY, GROUP_TIP, HIRE_SHARE, PEST, VIP } from "@/game/data/levels";
import { RECIPES, dishExp, sellPrice } from "@/game/data/recipes";
import { addPantry, hasRestArea, parseMastery, parsePantry, pileUid, popularityCap } from "@/game/engine/rules";
import { db } from "@/lib/db";
import { parseStats, recordEvents } from "@/game/server/quests";
import { GameError, dishOfDay, handle, json, limit, liveState, parseLayout, progress, readJson, requireGameUser, withRestaurant } from "@/game/server/restaurant";

const rid = z.string().max(40);
const schema = z.object({
  served: z.array(z.object({ recipeId: rid, count: z.number().int().min(0).max(500) })).max(20),
  angryCount: z.number().int().min(0).max(200),
  energy: z.array(z.object({ staffId: rid, spent: z.number().int().min(0).max(1000) })).max(20),
  rested: z.array(z.object({ staffId: rid, count: z.number().int().min(0).max(50) })).max(20).default([]),
  /** Món đã bưng cho khách VIP */
  vip: z.array(rid).max(3).default([]),
  vipAngry: z.number().int().min(0).max(5).default(0),
  pests: z.number().int().min(0).max(30).default(0),
  cleaned: z.number().int().min(0).max(300).default(0),
  /** Suất bán cho khách đi cặp (tip +20%) */
  tipped: z.array(z.object({ recipeId: rid, count: z.number().int().min(0).max(500) })).max(20).default([]),
});

/** Năng lượng hồi sau một lượt vào WC / ghế nghỉ */
const REST_GAIN = 35;
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

/**
 * Gửi theo lô kết quả mô phỏng trên máy (mỗi ~10 giây): suất đã bán, khách bỏ về, năng lượng đã dùng,
 * khách VIP, chuột đã đuổi, đĩa đã dọn, tip của khách đi cặp.
 * Server chỉ tin những gì kiểm được: suất bán ≤ suất thật trên quầy và ≤ tốc độ phục vụ có thể theo thời gian,
 * VIP tối đa một lần mỗi ~9 phút và phải nằm trong số suất đã bán, chuột/đĩa giới hạn theo thời gian,
 * năng lượng chỉ được trừ (trừ lượt nghỉ ở WC / ghế nghỉ), độ nổi tiếng không vượt trần.
 * Món đặc biệt hôm nay x1.8 vàng, +50% EXP. Bạn bè đang được thuê nhận 15% doanh thu cơ bản (ghi sau transaction).
 */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`sync:${user.id}`, 30);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) throw new GameError("Dữ liệu không hợp lệ");
    const body = parsed.data;
    const { out, shares } = await withRestaurant(user.id, async (tx, r) => {
      const now = new Date();
      const elapsed = Math.max(1, (now.getTime() - r.lastTickAt.getTime()) / 1000);
      const staff = await tx.gameStaff.findMany({ where: { restaurantId: r.id } });
      const waiters = staff.filter((s) => s.role === "WAITER" && s.status === "WORKING").length;
      let budget = Math.ceil(elapsed / 2) * Math.max(1, waiters) + 4;
      const special = dishOfDay(r, now);

      let served = 0;
      let coins = 0;
      let base = 0;
      let exp = 0;
      const mastery = parseMastery(r.dishMastery);
      const credited = new Map<string, number>();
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
        credited.set(recipeId, take);
        const price = sellPrice(recipe, mastery[recipe.id] ?? 0);
        const e = dishExp(recipe, mastery[recipe.id] ?? 0);
        base += take * price;
        coins += take * (recipeId === special ? Math.round(price * DISH_OF_DAY.coins) : price);
        exp += take * (recipeId === special ? Math.round(e * DISH_OF_DAY.exp) : e);
        if (take >= pile.servingsLeft) await tx.gameCookSlot.delete({ where: { id: pile.id } });
        else await tx.gameCookSlot.update({ where: { id: pile.id }, data: { servingsLeft: pile.servingsLeft - take } });
      }

      // Tip khách đi cặp: chỉ trên số suất đã được ghi nhận
      for (const t of body.tipped) {
        const recipe = RECIPES[t.recipeId];
        const ok = Math.min(t.count, credited.get(t.recipeId) ?? 0);
        if (!recipe || ok <= 0) continue;
        credited.set(t.recipeId, (credited.get(t.recipeId) ?? 0) - ok);
        coins += Math.round(ok * sellPrice(recipe, mastery[recipe.id] ?? 0) * GROUP_TIP);
      }

      // Khách VIP: tối đa một lần mỗi VIP.minGapSec, món phải nằm trong số suất vừa bán
      const stats = parseStats(r.stats);
      let pantry = parsePantry(r.ingredients);
      let popBonus = 0;
      let vipServed = 0;
      let lastVipAt = 0;
      const vipRecipe = body.vip.find((id) => (merged.get(id) ?? 0) > 0 && RECIPES[id]);
      if (vipRecipe && now.getTime() - stats.lastVipAt >= VIP.minGapSec * 1000) {
        const recipe = RECIPES[vipRecipe];
        coins += (VIP.coins - 1) * sellPrice(recipe, mastery[recipe.id] ?? 0);
        popBonus += VIP.popularity;
        pantry = addPantry(pantry, { [pick(RARE_INGREDIENTS)]: 1 });
        vipServed = 1;
        lastVipAt = now.getTime();
      }

      // Chuột: tối đa 1 con / 20 giây
      const pests = Math.min(body.pests, Math.floor(elapsed / 20) + 1, 3);
      const drops: Record<string, number> = {};
      for (let i = 0; i < pests; i++) {
        if (Math.random() >= PEST.dropChance) continue;
        const ing = pick(COMMON_INGREDIENTS);
        drops[ing] = (drops[ing] ?? 0) + 1;
      }
      coins += pests * PEST.coins;
      pantry = addPantry(pantry, drops);
      const cleaned = Math.min(body.cleaned, Math.ceil(elapsed / 2) + 2);

      const angry = Math.min(body.angryCount, Math.ceil(elapsed / 5) + 3);
      const vipAngry = Math.min(body.vipAngry, 1);
      const delta = Math.ceil(served / 4) - angry * 2 - vipAngry * VIP.angry + popBonus;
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
        data: { coins: { increment: coins }, popularity, lastTickAt: now, ingredients: json(pantry), ...p.data },
      });
      const unlocked = await recordEvents(
        tx,
        r.id,
        {
          add: { serve: served, earn: coins, clean: cleaned },
          tut: served ? "serve" : undefined,
          tutCount: served,
          stats: { served, vip: vipServed, pests, cleaned },
          lastVipAt,
        },
        now,
      );
      const share = Math.floor(base * HIRE_SHARE);
      const friends = share > 0 ? [...new Set(staff.map((s) => s.friendUserId).filter((x): x is string => !!x))] : [];
      return {
        out: { ...(await liveState(tx, r.id)), credited: { served, coins, exp, angry, vip: vipServed, pests }, levelUp: p.levelUp, unlocked },
        shares: friends.map((userId) => ({ userId, amount: share })),
      };
    });
    // Lương bạn bè: cộng dồn nguyên tử ngoài transaction (không khoá chéo hai quán)
    for (const s of shares) await db.gameRestaurant.updateMany({ where: { userId: s.userId }, data: { hireEarnings: { increment: s.amount } } });
    return Response.json({ ...out, now: Date.now() });
  });
}
