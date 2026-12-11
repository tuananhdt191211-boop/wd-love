import { z } from "zod";
import { RECIPES } from "@/game/data/recipes";
import { isPile, parseMastery, pileUid } from "@/game/engine/rules";
import { recordEvents } from "@/game/server/quests";
import { GameError, dishOfDay, handle, json, limit, liveState, moveToCounter, readJson, requireGameUser, withRestaurant } from "@/game/server/restaurant";

const schema = z.union([
  z.object({ stoveUid: z.string().min(1).max(40) }),
  z.object({ discard: z.string().min(1).max(40) }),
]);

/**
 * Bưng mẻ đã chín từ bếp ra quầy (thành các suất `servingsLeft`); bếp được trả lại để nấu tiếp,
 * hoặc nấu ngay món đã xếp hàng. Quầy bày được `capacity` loại món; cùng món thì cộng dồn.
 * Mỗi mẻ bưng ra +1 kinh nghiệm món (món đặc biệt hôm nay: 50% cơ hội +1 nữa). `discard` bỏ một món trên quầy.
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
      if (!(await moveToCounter(tx, r, slot, new Date()))) throw new GameError("Quầy đã đầy: bán bớt hoặc bỏ một món, hay mua thêm quầy");
      if (recipe) {
        const mastery = parseMastery(r.dishMastery);
        const bonus = dishOfDay(r) === recipe.id && Math.random() < 0.5 ? 1 : 0;
        mastery[recipe.id] = (mastery[recipe.id] ?? 0) + 1 + bonus;
        await tx.gameRestaurant.update({ where: { id: r.id }, data: { dishMastery: json(mastery) } });
      }
      // Mẻ xếp hàng vừa bắt đầu nấu: tính vào nhiệm vụ "Nấu mẻ" lúc này (không tính lúc xếp hàng, tránh xếp / huỷ liên tục)
      await recordEvents(tx, r.id, { tut: "collect", ...(slot.queuedRecipeId && RECIPES[slot.queuedRecipeId] ? { add: { cook: 1 } } : {}) });
      return liveState(tx, r.id);
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
