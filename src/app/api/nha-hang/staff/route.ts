import { z } from "zod";
import { FEED_COST, STAFF_HIRE_COST, levelDef } from "@/game/data/levels";
import { db } from "@/lib/db";
import {
  GameError,
  HATS,
  ROLES,
  SHIRTS,
  defaultOutfit,
  handle,
  json,
  limit,
  liveState,
  randomStaffName,
  readJson,
  requireGameUser,
  roleOf,
  shortName,
  withRestaurant,
} from "@/game/server/restaurant";

const id = z.string().min(1).max(40);
const role = z.enum(ROLES as [string, ...string[]]);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("toggle_rest"), staffId: id }),
  z.object({ action: z.literal("feed"), staffId: id }),
  z.object({ action: z.literal("fire"), staffId: id }),
  z.object({ action: z.literal("hire"), role, friendUserId: id.optional() }),
  z.object({ action: z.literal("set_role"), staffId: id, role }),
  z.object({
    action: z.literal("set_outfit"),
    staffId: id,
    outfit: z.object({
      hat: z.enum(HATS as [string, ...string[]]),
      shirt: z.enum(SHIRTS as [string, ...string[]]),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    }),
  }),
]);

/**
 * Nhân viên: thuê (4 vai, kể cả nhân vật của một người bạn đã kết bạn), đổi vai, đổi đồng phục,
 * cho nghỉ / làm lại, cho ăn (25 vàng, hồi đầy năng lượng), cho nghỉ việc.
 */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`staff:${user.id}`, 40);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) throw new GameError("Dữ liệu không hợp lệ");
    const body = parsed.data;
    const out = await withRestaurant(user.id, async (tx, r) => {
      if (body.action === "hire") {
        const count = await tx.gameStaff.count({ where: { restaurantId: r.id } });
        const max = levelDef(r.level).maxStaff;
        if (count >= max) throw new GameError(`Cấp ${r.level} thuê tối đa ${max} người`);
        const newRole = roleOf(body.role);
        const price = STAFF_HIRE_COST[newRole];
        if (r.coins < price) throw new GameError(`Cần ${price} vàng để thuê`);
        let name = randomStaffName();
        let friendUserId: string | null = null;
        if (body.friendUserId) {
          const link = await tx.gameFriend.findUnique({
            where: { userId_friendId: { userId: user.id, friendId: body.friendUserId } },
            select: { status: true },
          });
          if (link?.status !== "ACCEPTED") throw new GameError("Chỉ thuê được bạn bè đã kết bạn");
          const friend = await db.user.findUnique({ where: { id: body.friendUserId }, select: { name: true, blockedAt: true } });
          if (!friend || friend.blockedAt) throw new GameError("Không tìm thấy người chơi này");
          if (await tx.gameStaff.findFirst({ where: { restaurantId: r.id, friendUserId: body.friendUserId } })) throw new GameError("Bạn này đang làm ở quán rồi");
          name = shortName(friend.name);
          friendUserId = body.friendUserId;
        }
        await tx.gameRestaurant.update({ where: { id: r.id }, data: { coins: { decrement: price } } });
        await tx.gameStaff.create({ data: { restaurantId: r.id, role: newRole, name, friendUserId, outfit: json(defaultOutfit(newRole)) } });
        return liveState(tx, r.id);
      }
      const s = await tx.gameStaff.findFirst({ where: { id: body.staffId, restaurantId: r.id } });
      if (!s) throw new GameError("Không tìm thấy nhân viên");
      switch (body.action) {
        case "feed":
          if (r.coins < FEED_COST) throw new GameError(`Cần ${FEED_COST} vàng`);
          await tx.gameRestaurant.update({ where: { id: r.id }, data: { coins: { decrement: FEED_COST } } });
          await tx.gameStaff.update({ where: { id: s.id }, data: { energy: 100, status: "WORKING" } });
          break;
        case "fire":
          if ((await tx.gameStaff.count({ where: { restaurantId: r.id } })) <= 1) throw new GameError("Quán cần ít nhất một người");
          await tx.gameStaff.delete({ where: { id: s.id } });
          break;
        case "set_role":
          await tx.gameStaff.update({ where: { id: s.id }, data: { role: roleOf(body.role), outfit: json(defaultOutfit(roleOf(body.role), (s.outfit as { color?: string } | null)?.color)) } });
          break;
        case "set_outfit":
          await tx.gameStaff.update({ where: { id: s.id }, data: { outfit: json({ ...body.outfit, color: body.outfit.color.toLowerCase() }) } });
          break;
        case "toggle_rest": {
          // Nghỉ → làm: cộng phần năng lượng đã hồi trong lúc nghỉ (1 điểm / 18 giây)
          const gain = s.status === "RESTING" ? Math.floor((Date.now() - s.updatedAt.getTime()) / 18_000) : 0;
          await tx.gameStaff.update({
            where: { id: s.id },
            data: { status: s.status === "RESTING" ? "WORKING" : "RESTING", energy: Math.min(100, s.energy + gain) },
          });
        }
      }
      return liveState(tx, r.id);
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
