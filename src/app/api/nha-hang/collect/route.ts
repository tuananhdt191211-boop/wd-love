import { z } from "zod";
import { RECIPES } from "@/game/data/recipes";
import { counterCapacity, isPile, parseMastery, pileUid } from "@/game/engine/rules";
import { GameError, handle, json, limit, liveState, parseLayout, readJson, requireGameUser, withRestaurant } from "@/game/server/restaurant";

const schema = z.union([
  z.object({ stoveUid: z.string().min(1).max(40) }),
  z.object({ discard: z.string().min(1).max(40) }),
]);

/**
 * Bưng mẻ đã chín từ bếp ra quầy (thành các suất `servingsLeft`); bếp được trả lại để nấu tiếp.
 * Quầy bày được `capacity` loại món; cùng món thì cộng dồn. Mỗi mẻ bưng ra +1 kinh nghiệm món (cấp món → giá bán).
 * `discard` bỏ một món trên quầy cho trống chỗ.
 */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`collect:${user.id}`, 60);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) throw new GameError("Dữ liệu không hợp lệ");
    const body = parsed.data;
    const out = await withRestaurant(user.id, async (tx, r) => {
      if ("discard" in body) {
        await tx.gameCookSlot.deleteMany({ where: { restaurantId: r.id, stoveUid: pileUid(body.discard) } });
        return liveState(tx, r.id);
      }
      const slot = await tx.gameCookSlot.findUnique({ where: { restaurantId_stoveUid: { restaurantId: r.id, stoveUid: body.stoveUid } } });
      if (!slot || isPile(slot)) throw new GameError("Bếp này không có mẻ nào");
      if (slot.finishAt.getTime() > Date.now()) throw new GameError("Món chưa chín");
      const recipe = RECIPES[slot.recipeId];
      if (!recipe) {
        await tx.gameCookSlot.delete({ where: { id: slot.id } });
        return liveState(tx, r.id);
      }
      const piles = (await tx.gameCookSlot.findMany({ where: { restaurantId: r.id } })).filter(isPile);
      const same = piles.find((p) => p.recipeId === slot.recipeId);
      if (same) {
        await tx.gameCookSlot.update({ where: { id: same.id }, data: { servingsLeft: same.servingsLeft + recipe.servings } });
        await tx.gameCookSlot.delete({ where: { id: slot.id } });
      } else {
        if (piles.length >= counterCapacity(parseLayout(r.layout))) throw new GameError("Quầy đã đầy: bán bớt hoặc bỏ một món, hay mua thêm quầy");
        await tx.gameCookSlot.update({ where: { id: slot.id }, data: { stoveUid: pileUid(slot.recipeId), status: "READY", servingsLeft: recipe.servings } });
      }
      const mastery = parseMastery(r.dishMastery);
      mastery[recipe.id] = (mastery[recipe.id] ?? 0) + 1;
      await tx.gameRestaurant.update({ where: { id: r.id }, data: { dishMastery: json(mastery) } });
      return liveState(tx, r.id);
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
