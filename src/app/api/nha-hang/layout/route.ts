import { z } from "zod";
import { FURNITURE } from "@/game/data/furniture";
import { MAX_PRESETS, nextExpansion } from "@/game/data/levels";
import type { InventoryItem, PlacedItem } from "@/game/data/types";
import { validateLayout } from "@/game/engine/pathfinding";
import { applyPreset, decorScore, growLayout, isPile, isUnlockedRecipe, layoutCost, menuLimit, storeAll } from "@/game/engine/rules";
import { friendCount, recordEvents } from "@/game/server/quests";
import { GameError, handle, json, limit, liveState, parseInventory, parseLayout, parsePresets, readJson, requireGameUser, withRestaurant } from "@/game/server/restaurant";

const item = z.object({
  uid: z.string().min(3).max(40),
  itemId: z.string().min(1).max(40),
  gx: z.number().int().min(0).max(31),
  gy: z.number().int().min(0).max(31),
  rot: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
});

const schema = z.object({
  /** Không có = lưu trang trí / thực đơn / tên như trước */
  action: z.enum(["store_all", "save_preset", "apply_preset", "delete_preset", "expand"]).optional(),
  slot: z.number().int().min(0).max(MAX_PRESETS - 1).optional(),
  presetName: z.string().max(40).optional(),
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
 * Thêm: `store_all` cất mọi đồ (trừ cửa, bếp đang nấu) vào kho; `save_preset` / `apply_preset` / `delete_preset`
 * với tối đa 3 mẫu bố cục (áp mẫu bằng đồ đang có, thiếu thì bỏ trống, dư thì cất kho);
 * `expand` mở rộng sàn sớm (đủ cấp + đủ bạn, hoặc trả vàng).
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
      const slots = await tx.gameCookSlot.findMany({ where: { restaurantId: r.id } });
      const busyStoves = new Set(slots.filter((s) => !isPile(s)).map((s) => s.stoveUid));
      const presets = parsePresets(r.layoutPresets);

      if (body.action === "expand") {
        const next = nextExpansion(r.gridSize);
        if (!next) throw new GameError("Sàn đã rộng tối đa");
        if (r.level < next.earlyLevel) throw new GameError(`Cần cấp ${next.earlyLevel} để mở sớm sàn ${next.size}×${next.size}`);
        const friends = await friendCount(tx, user.id);
        const free = r.level >= next.level || friends >= next.friends;
        if (!free && r.coins < next.coins) throw new GameError(`Cần ${next.friends} bạn bè hoặc ${next.coins} vàng`);
        await tx.gameRestaurant.update({
          where: { id: r.id },
          data: { gridSize: next.size, layout: json(growLayout(prev.layout, next.size)), ...(free ? {} : { coins: { decrement: next.coins } }) },
        });
        return { ...(await liveState(tx, r.id)), expanded: next.size };
      }

      if (body.action === "save_preset" || body.action === "delete_preset") {
        const slot = body.slot ?? 0;
        const list = [...presets];
        if (body.action === "delete_preset") list.splice(slot, 1);
        else {
          const name = (body.presetName ?? "").replace(/\s+/g, " ").trim().slice(0, 24) || `Bố cục ${slot + 1}`;
          list[Math.min(slot, list.length)] = { name, layout: prev.layout, wallTheme: r.wallTheme, floorTheme: r.floorTheme };
        }
        await tx.gameRestaurant.update({ where: { id: r.id }, data: { layoutPresets: json(list.slice(0, MAX_PRESETS)) } });
        return liveState(tx, r.id);
      }

      let next: { layout: PlacedItem[]; inventory: InventoryItem[]; wallTheme: string; floorTheme: string };
      if (body.action === "store_all") next = { ...storeAll(prev, busyStoves), wallTheme: r.wallTheme, floorTheme: r.floorTheme };
      else if (body.action === "apply_preset") {
        const p = presets[body.slot ?? 0];
        if (!p) throw new GameError("Chưa có mẫu bố cục ở ô này");
        next = { ...applyPreset(prev, p.layout, r.gridSize), wallTheme: p.wallTheme, floorTheme: p.floorTheme };
      } else
        next = {
          layout: body.layout ?? prev.layout,
          inventory: body.inventory ?? prev.inventory,
          wallTheme: body.wallTheme ?? r.wallTheme,
          floorTheme: body.floorTheme ?? r.floorTheme,
        };
      const cost = layoutCost(prev, next, r.level);
      if (!cost.ok) throw new GameError(cost.errors[0]);
      const layoutChanged = body.layout || body.action;
      if (layoutChanged) {
        // Cất hết là bước trung gian: chưa bắt buộc đủ bếp / quầy / ghế
        if (body.action !== "store_all") {
          const check = validateLayout(r.gridSize, next.layout);
          if (!check.ok) throw new GameError(check.errors[0]);
        }
        const stoves = new Set(next.layout.filter((i) => FURNITURE[i.itemId]?.kind === "stove").map((i) => i.uid));
        if ([...busyStoves].some((uid) => !stoves.has(uid))) throw new GameError("Có bếp đang nấu: đợi món chín rồi mới cất hoặc bán bếp đó");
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
          decorScore: decorScore(next.layout),
        },
      });
      // Hướng dẫn bước 1: đã mua và đặt một món đồ mới
      const placed = new Set(next.layout.map((i) => i.uid));
      if (cost.bought.some((uid) => placed.has(uid))) await recordEvents(tx, r.id, { tut: "place" });
      else await recordEvents(tx, r.id, {});
      return { ...(await liveState(tx, r.id)), cost: { buy: cost.buy, refund: cost.refund, themes: cost.themes } };
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
