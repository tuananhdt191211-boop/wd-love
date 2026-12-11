import { z } from "zod";
import { FURNITURE } from "@/game/data/furniture";
import { validateLayout } from "@/game/engine/pathfinding";
import { isPile, isUnlockedRecipe, layoutCost, menuLimit } from "@/game/engine/rules";
import { GameError, handle, json, limit, liveState, parseInventory, parseLayout, readJson, requireGameUser, withRestaurant } from "@/game/server/restaurant";

const item = z.object({
  uid: z.string().min(3).max(40),
  itemId: z.string().min(1).max(40),
  gx: z.number().int().min(0).max(31),
  gy: z.number().int().min(0).max(31),
  rot: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
});

const schema = z.object({
  layout: z.array(item).max(300).optional(),
  inventory: z.array(z.object({ uid: z.string().min(3).max(40), itemId: z.string().min(1).max(40) })).max(300).optional(),
  wallTheme: z.string().max(40).optional(),
  floorTheme: z.string().max(40).optional(),
  menuIds: z.array(z.string().max(40)).max(12).optional(),
  name: z.string().max(80).optional(),
});

/**
 * Lưu trang trí (layout + kho + nền/tường), thực đơn, tên quán trong một transaction.
 * Tiền tính lại trên server: đồ mới (uid chưa có) trừ giá, đồ biến mất hoàn 50%, đổi nền/tường trả giá mẫu mới.
 */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`layout:${user.id}`, 20);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) throw new GameError("Dữ liệu không hợp lệ");
    const body = parsed.data;
    const out = await withRestaurant(user.id, async (tx, r) => {
      const prev = { layout: parseLayout(r.layout), inventory: parseInventory(r.inventory), wallTheme: r.wallTheme, floorTheme: r.floorTheme };
      const next = {
        layout: body.layout ?? prev.layout,
        inventory: body.inventory ?? prev.inventory,
        wallTheme: body.wallTheme ?? r.wallTheme,
        floorTheme: body.floorTheme ?? r.floorTheme,
      };
      const cost = layoutCost(prev, next, r.level);
      if (!cost.ok) throw new GameError(cost.errors[0]);
      if (body.layout) {
        const check = validateLayout(r.gridSize, next.layout);
        if (!check.ok) throw new GameError(check.errors[0]);
        const stoves = new Set(next.layout.filter((i) => FURNITURE[i.itemId]?.kind === "stove").map((i) => i.uid));
        const busy = (await tx.gameCookSlot.findMany({ where: { restaurantId: r.id } })).filter((s) => !isPile(s) && !stoves.has(s.stoveUid));
        if (busy.length) throw new GameError("Có bếp đang nấu: đợi món chín rồi mới cất hoặc bán bếp đó");
      }
      let menuIds = r.menuIds;
      if (body.menuIds) {
        menuIds = [...new Set(body.menuIds)];
        if (menuIds.some((id) => !isUnlockedRecipe(id, r.level))) throw new GameError("Có món chưa mở khoá");
        if (menuIds.length > menuLimit(r.level)) throw new GameError(`Thực đơn cấp ${r.level} có tối đa ${menuLimit(r.level)} món`);
      }
      let name = r.name;
      if (body.name !== undefined) {
        name = body.name.replace(/\s+/g, " ").trim();
        if (name.length < 2 || name.length > 40) throw new GameError("Tên quán dài 2–40 ký tự");
      }
      if (r.coins + cost.delta < 0) throw new GameError(`Không đủ vàng: cần ${-cost.delta}, đang có ${r.coins}`);
      await tx.gameRestaurant.update({
        where: { id: r.id },
        data: {
          coins: { increment: cost.delta },
          layout: json(next.layout),
          inventory: json(next.inventory),
          wallTheme: next.wallTheme,
          floorTheme: next.floorTheme,
          menuIds,
          name,
        },
      });
      return { ...(await liveState(tx, r.id)), cost: { buy: cost.buy, refund: cost.refund, themes: cost.themes } };
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
