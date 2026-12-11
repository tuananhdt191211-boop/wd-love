import { z } from "zod";
import { FEED_COST, STAFF_HIRE_COST, levelDef } from "@/game/data/levels";
import { db } from "@/lib/db";
import { GameError, OUTFITS, handle, limit, liveState, randomStaffName, readJson, requireGameUser, shortName, withRestaurant } from "@/game/server/restaurant";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("toggle_rest"), staffId: z.string().min(1).max(40) }),
  z.object({ action: z.literal("feed"), staffId: z.string().min(1).max(40) }),
  z.object({ action: z.literal("hire"), role: z.enum(["CHEF", "WAITER"]), friendRestaurantId: z.string().min(1).max(40).optional() }),
]);

/** Cho nghỉ / làm lại, cho ăn tăng lực (25 vàng, hồi đầy năng lượng), thuê thêm người (kể cả nhân vật của bạn chơi) */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`staff:${user.id}`, 30);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) throw new GameError("Dữ liệu không hợp lệ");
    const body = parsed.data;
    const out = await withRestaurant(user.id, async (tx, r) => {
      if (body.action === "hire") {
        const count = await tx.gameStaff.count({ where: { restaurantId: r.id } });
        const max = levelDef(r.level).maxStaff;
        if (count >= max) throw new GameError(`Cấp ${r.level} thuê tối đa ${max} người`);
        const price = STAFF_HIRE_COST[body.role];
        if (r.coins < price) throw new GameError(`Cần ${price} vàng để thuê`);
        let name = randomStaffName();
        let friendUserId: string | null = null;
        if (body.friendRestaurantId) {
          const friend = await db.gameRestaurant.findUnique({ where: { id: body.friendRestaurantId }, select: { userId: true, user: { select: { name: true, blockedAt: true } } } });
          if (!friend || friend.user.blockedAt || friend.userId === user.id) throw new GameError("Không tìm thấy người chơi này");
          if (await tx.gameStaff.findFirst({ where: { restaurantId: r.id, friendUserId: friend.userId } })) throw new GameError("Bạn này đang làm ở quán rồi");
          name = shortName(friend.user.name);
          friendUserId = friend.userId;
        }
        await tx.gameRestaurant.update({ where: { id: r.id }, data: { coins: { decrement: price } } });
        await tx.gameStaff.create({
          data: { restaurantId: r.id, role: body.role, name, friendUserId, outfitColor: OUTFITS[Math.floor(Math.random() * OUTFITS.length)] },
        });
        return liveState(tx, r.id);
      }
      const s = await tx.gameStaff.findFirst({ where: { id: body.staffId, restaurantId: r.id } });
      if (!s) throw new GameError("Không tìm thấy nhân viên");
      if (body.action === "feed") {
        if (r.coins < FEED_COST) throw new GameError(`Cần ${FEED_COST} vàng`);
        await tx.gameRestaurant.update({ where: { id: r.id }, data: { coins: { decrement: FEED_COST } } });
        await tx.gameStaff.update({ where: { id: s.id }, data: { energy: 100, status: "WORKING" } });
      } else {
        // Nghỉ → làm: cộng phần năng lượng đã hồi trong lúc nghỉ (1 điểm / 18 giây)
        const gain = s.status === "RESTING" ? Math.floor((Date.now() - s.updatedAt.getTime()) / 18_000) : 0;
        await tx.gameStaff.update({
          where: { id: s.id },
          data: { status: s.status === "RESTING" ? "WORKING" : "RESTING", energy: Math.min(100, s.energy + gain) },
        });
      }
      return liveState(tx, r.id);
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
