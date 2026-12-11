import { z } from "zod";
import { FURNITURE } from "@/game/data/furniture";
import { INGREDIENTS } from "@/game/data/ingredients";
import { RECIPES } from "@/game/data/recipes";
import { addPantry, missingFor, parsePantry } from "@/game/engine/rules";
import { GameError, handle, json, limit, liveState, parseLayout, readJson, requireGameUser, withRestaurant } from "@/game/server/restaurant";

const schema = z.object({ stoveUid: z.string().min(1).max(40), recipeId: z.string().min(1).max(40) });

/** Bắt đầu nấu một mẻ trên một bếp: trừ nguyên liệu trong kho và tiền gas/gia vị, đặt giờ chín */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`cook:${user.id}`, 60);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) throw new GameError("Dữ liệu không hợp lệ");
    const { stoveUid, recipeId } = parsed.data;
    const out = await withRestaurant(user.id, async (tx, r) => {
      const stove = parseLayout(r.layout).find((i) => i.uid === stoveUid);
      const def = stove ? FURNITURE[stove.itemId] : undefined;
      if (!def || def.kind !== "stove") throw new GameError("Không tìm thấy bếp này");
      const recipe = RECIPES[recipeId];
      if (!recipe) throw new GameError("Món không tồn tại");
      if (recipe.unlockLevel > r.level) throw new GameError(`${recipe.name} mở ở cấp ${recipe.unlockLevel}`);
      if (await tx.gameCookSlot.findUnique({ where: { restaurantId_stoveUid: { restaurantId: r.id, stoveUid } } })) throw new GameError("Bếp đang bận");
      const pantry = parsePantry(r.ingredients);
      const missing = missingFor(pantry, recipe.ingredientsReq);
      if (missing.length)
        throw new GameError(`Thiếu nguyên liệu: ${missing.map((m) => `${INGREDIENTS[m.id]?.name ?? m.id} (${m.have}/${m.need})`).join(", ")}`);
      if (r.coins < recipe.costCoins) throw new GameError(`Cần ${recipe.costCoins} vàng tiền gas, gia vị`);
      const now = Date.now();
      const ms = Math.round(recipe.cookSeconds * (def.cookSpeed ?? 1) * 1000);
      const used = Object.fromEntries(Object.entries(recipe.ingredientsReq).map(([id, q]) => [id, -q]));
      await tx.gameRestaurant.update({ where: { id: r.id }, data: { coins: { decrement: recipe.costCoins }, ingredients: json(addPantry(pantry, used)) } });
      await tx.gameCookSlot.create({ data: { restaurantId: r.id, stoveUid, recipeId, startedAt: new Date(now), finishAt: new Date(now + ms) } });
      return liveState(tx, r.id);
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
