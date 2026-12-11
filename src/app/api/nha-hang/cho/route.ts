import { connection } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { INGREDIENTS } from "@/game/data/ingredients";
import { MAX_OPEN_TRADES } from "@/game/data/levels";
import type { TradeView } from "@/game/data/types";
import { addPantry, parsePantry } from "@/game/engine/rules";
import { GameError, handle, json, limit, liveState, readJson, requireGameUser, shortName, withRestaurant, withTwoRestaurants } from "@/game/server/restaurant";

const ing = z.string().min(1).max(40);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("buy"), ingredientId: ing, qty: z.number().int().min(1).max(50) }),
  z.object({ action: z.literal("create"), offerIng: ing, offerQty: z.number().int().min(1).max(2), wantIng: ing, wantQty: z.number().int().min(1).max(2) }),
  z.object({ action: z.literal("accept"), tradeId: z.string().min(1).max(40) }),
  z.object({ action: z.literal("cancel"), tradeId: z.string().min(1).max(40) }),
]);

/** Tỉ lệ đổi cho phép: 1 đổi 1, 2 đổi 1, 1 đổi 2 */
const RATIOS = new Set(["1:1", "2:1", "1:2"]);

async function openTrades(userId: string): Promise<TradeView[]> {
  const [mine, others] = await Promise.all([
    db.gameTrade.findMany({ where: { status: "OPEN", creatorId: userId }, orderBy: { createdAt: "desc" } }),
    db.gameTrade.findMany({ where: { status: "OPEN", creatorId: { not: userId } }, orderBy: { createdAt: "desc" }, take: 40 }),
  ]);
  const ids = [...new Set(others.map((t) => t.creatorId))];
  const users = await db.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, blockedAt: true } });
  const byId = new Map(users.map((u) => [u.id, u]));
  return [...mine, ...others.filter((t) => byId.get(t.creatorId) && !byId.get(t.creatorId)!.blockedAt)].map((t) => ({
    id: t.id,
    mine: t.creatorId === userId,
    owner: t.creatorId === userId ? "Bạn" : shortName(byId.get(t.creatorId)?.name),
    offerIng: t.offerIng,
    offerQty: t.offerQty,
    wantIng: t.wantIng,
    wantQty: t.wantQty,
    createdAt: t.createdAt.getTime(),
  }));
}

/** Chợ: các lời rao đổi nguyên liệu đang mở */
export async function GET() {
  await connection();
  return handle(async () => {
    const user = await requireGameUser();
    limit(`cho:get:${user.id}`, 60);
    return Response.json({ trades: await openTrades(user.id) }, { headers: { "Cache-Control": "private, no-store" } });
  });
}

/**
 * Mua nguyên liệu thường bằng vàng; rao đổi (nguyên liệu đem rao được giữ lại cho tới khi có người đổi hoặc huỷ);
 * nhận đổi (khoá cả hai quán, đổi một lần duy nhất); huỷ lời rao (trả lại nguyên liệu).
 */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`cho:${user.id}`, 30);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) throw new GameError("Dữ liệu không hợp lệ");
    const body = parsed.data;

    if (body.action === "accept") {
      const trade = await db.gameTrade.findUnique({ where: { id: body.tradeId } });
      if (!trade || trade.status !== "OPEN") throw new GameError("Lời rao này đã xong hoặc bị huỷ");
      if (trade.creatorId === user.id) throw new GameError("Đây là lời rao của bạn");
      const out = await withTwoRestaurants(user.id, trade.creatorId, async (tx, me, them) => {
        const mine = parsePantry(me.ingredients);
        if ((mine[trade.wantIng] ?? 0) < trade.wantQty)
          throw new GameError(`Cần ${trade.wantQty} ${INGREDIENTS[trade.wantIng]?.name ?? trade.wantIng} để đổi`);
        const done = await tx.gameTrade.updateMany({ where: { id: trade.id, status: "OPEN" }, data: { status: "DONE" } });
        if (!done.count) throw new GameError("Lời rao này vừa có người đổi");
        await tx.gameRestaurant.update({
          where: { id: me.id },
          data: { ingredients: json(addPantry(mine, { [trade.wantIng]: -trade.wantQty, [trade.offerIng]: trade.offerQty })) },
        });
        await tx.gameRestaurant.update({
          where: { id: them.id },
          data: { ingredients: json(addPantry(parsePantry(them.ingredients), { [trade.wantIng]: trade.wantQty })) },
        });
        return liveState(tx, me.id);
      });
      return Response.json({ ...out, trades: await openTrades(user.id), now: Date.now() });
    }

    const out = await withRestaurant(user.id, async (tx, r) => {
      const pantry = parsePantry(r.ingredients);
      switch (body.action) {
        case "buy": {
          const def = INGREDIENTS[body.ingredientId];
          if (!def) throw new GameError("Nguyên liệu không tồn tại");
          if (def.rarity !== "common") throw new GameError(`${def.name} là đồ hiếm: chỉ có từ quà, đố vui hoặc đổi ở chợ`);
          const price = def.price * body.qty;
          if (r.coins < price) throw new GameError(`Cần ${price} vàng`);
          await tx.gameRestaurant.update({
            where: { id: r.id },
            data: { coins: { decrement: price }, ingredients: json(addPantry(pantry, { [def.id]: body.qty })) },
          });
          break;
        }
        case "create": {
          if (!INGREDIENTS[body.offerIng] || !INGREDIENTS[body.wantIng]) throw new GameError("Nguyên liệu không tồn tại");
          if (body.offerIng === body.wantIng) throw new GameError("Chọn hai nguyên liệu khác nhau");
          if (!RATIOS.has(`${body.offerQty}:${body.wantQty}`)) throw new GameError("Chỉ đổi 1-1, 2-1 hoặc 1-2");
          if ((pantry[body.offerIng] ?? 0) < body.offerQty) throw new GameError(`Kho không đủ ${INGREDIENTS[body.offerIng].name}`);
          const open = await tx.gameTrade.count({ where: { creatorId: user.id, status: "OPEN" } });
          if (open >= MAX_OPEN_TRADES) throw new GameError(`Tối đa ${MAX_OPEN_TRADES} lời rao cùng lúc`);
          await tx.gameRestaurant.update({ where: { id: r.id }, data: { ingredients: json(addPantry(pantry, { [body.offerIng]: -body.offerQty })) } });
          await tx.gameTrade.create({ data: { creatorId: user.id, offerIng: body.offerIng, offerQty: body.offerQty, wantIng: body.wantIng, wantQty: body.wantQty } });
          break;
        }
        case "cancel": {
          const t = await tx.gameTrade.findUnique({ where: { id: body.tradeId } });
          if (!t || t.creatorId !== user.id) throw new GameError("Không tìm thấy lời rao");
          const done = await tx.gameTrade.updateMany({ where: { id: t.id, status: "OPEN" }, data: { status: "CANCELLED" } });
          if (!done.count) throw new GameError("Lời rao này đã có người đổi");
          await tx.gameRestaurant.update({ where: { id: r.id }, data: { ingredients: json(addPantry(pantry, { [t.offerIng]: t.offerQty })) } });
          break;
        }
      }
      return liveState(tx, r.id);
    });
    return Response.json({ ...out, trades: await openTrades(user.id), now: Date.now() });
  });
}
