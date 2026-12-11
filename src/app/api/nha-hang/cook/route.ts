import { z } from "zod";
import { FURNITURE } from "@/game/data/furniture";
import { INGREDIENTS } from "@/game/data/ingredients";
import { RECIPES } from "@/game/data/recipes";
import { addPantry, missingFor, parsePantry } from "@/game/engine/rules";
import { recordEvents } from "@/game/server/quests";
import { GameError, handle, json, limit, liveState, mirrorQueue, parseLayout, readJson, requireGameUser, withRestaurant } from "@/game/server/restaurant";

const id = z.string().min(1).max(40);
const schema = z.union([
  z.object({ stoveUid: id, recipeId: id, queue: z.boolean().optional() }),
  z.object({ stoveUid: id, unqueue: z.literal(true) }),
]);

/**
 * Bắt đầu nấu một mẻ trên một bếp: trừ nguyên liệu trong kho và tiền gas/gia vị, đặt giờ chín.
 * `queue: true` khi bếp đang bận: xếp hàng trước 1 mẻ kế tiếp (trừ đồ ngay), bếp tự nấu khi mẻ trước được bưng ra.
 * `unqueue` huỷ mẻ đang xếp hàng, trả lại nguyên liệu và tiền.
 */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`cook:${user.id}`, 60);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) throw new GameError("Dữ liệu không hợp lệ");
    const body = parsed.data;
    const out = await withRestaurant(user.id, async (tx, r) => {
      const stoveUid = body.stoveUid;
      const stove = parseLayout(r.layout).find((i) => i.uid === stoveUid);
      const def = stove ? FURNITURE[stove.itemId] : undefined;
      if (!def || def.kind !== "stove") throw new GameError("Không tìm thấy bếp này");
      const current = await tx.gameCookSlot.findUnique({ where: { restaurantId_stoveUid: { restaurantId: r.id, stoveUid } } });
      const pantry = parsePantry(r.ingredients);

      if ("unqueue" in body) {
        const q = current?.queuedRecipeId ? RECIPES[current.queuedRecipeId] : undefined;
        if (!current || !q) throw new GameError("Bếp này không có món xếp hàng");
        await tx.gameCookSlot.update({ where: { id: current.id }, data: { queuedRecipeId: null } });
        await tx.gameRestaurant.update({ where: { id: r.id }, data: { coins: { increment: q.costCoins }, ingredients: json(addPantry(pantry, q.ingredientsReq)) } });
        await mirrorQueue(tx, r.id);
        return liveState(tx, r.id);
      }

      const recipe = RECIPES[body.recipeId];
      if (!recipe) throw new GameError("Món không tồn tại");
      if (recipe.unlockLevel > r.level) throw new GameError(`${recipe.name} mở ở cấp ${recipe.unlockLevel}`);
      if (current && !body.queue) throw new GameError("Bếp đang bận");
      if (current?.queuedRecipeId) throw new GameError("Bếp này đã có một món xếp hàng");
      const missing = missingFor(pantry, recipe.ingredientsReq);
      if (missing.length)
        throw new GameError(`Thiếu nguyên liệu: ${missing.map((m) => `${INGREDIENTS[m.id]?.name ?? m.id} (${m.have}/${m.need})`).join(", ")}`);
      if (r.coins < recipe.costCoins) throw new GameError(`Cần ${recipe.costCoins} vàng tiền gas, gia vị`);
      const used = Object.fromEntries(Object.entries(recipe.ingredientsReq).map(([k, q]) => [k, -q]));
      await tx.gameRestaurant.update({ where: { id: r.id }, data: { coins: { decrement: recipe.costCoins }, ingredients: json(addPantry(pantry, used)) } });
      if (current) {
        await tx.gameCookSlot.update({ where: { id: current.id }, data: { queuedRecipeId: recipe.id } });
        await mirrorQueue(tx, r.id);
      } else {
        const now = Date.now();
        const ms = Math.round(recipe.cookSeconds * (def.cookSpeed ?? 1) * 1000);
        await tx.gameCookSlot.create({ data: { restaurantId: r.id, stoveUid, recipeId: recipe.id, startedAt: new Date(now), finishAt: new Date(now + ms) } });
      }
      // Xếp hàng chưa tính nhiệm vụ: tính khi mẻ đó thực sự bắt đầu (collect)
      if (!current) await recordEvents(tx, r.id, { add: { cook: 1 }, tut: "cook" });
      return liveState(tx, r.id);
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
