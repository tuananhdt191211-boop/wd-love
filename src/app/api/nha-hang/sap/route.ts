import { connection } from "next/server";
import { z } from "zod";
import { COMMON_INGREDIENTS, INGREDIENTS, RARE_INGREDIENTS } from "@/game/data/ingredients";
import { STALL } from "@/game/data/levels";
import type { StallItem } from "@/game/data/types";
import { addPantry, parsePantry, vnDayKey } from "@/game/engine/rules";
import { GameError, ensureRestaurant, handle, json, limit, liveState, readJson, requireGameUser, withRestaurant } from "@/game/server/restaurant";

/** Băm ổn định theo ngày: mọi người cùng thấy một sạp trong ngày */
function seeded(day: string) {
  let h = 2166136261;
  for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
    h = (h ^ (h >>> 16)) >>> 0;
    return h / 4294967296;
  };
}

/** 4 nguyên liệu bán hôm nay (3 thường giảm giá, 1 hiếm) */
function stallFor(day: string) {
  const rnd = seeded(`sap|${day}`);
  const pool = [...COMMON_INGREDIENTS];
  const common: string[] = [];
  while (common.length < 3 && pool.length) common.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  const rare = RARE_INGREDIENTS[Math.floor(rnd() * RARE_INGREDIENTS.length)];
  return [
    ...common.map((id) => ({ ingredientId: id, price: Math.max(2, Math.ceil((INGREDIENTS[id]?.price ?? 5) * STALL.commonDiscount)) })),
    { ingredientId: rare, price: STALL.rarePrice },
  ];
}

const boughtToday = (r: { dailyStallDate: string | null; dailyStallBought: unknown }, day: string): Record<string, number> =>
  r.dailyStallDate === day ? parsePantry(r.dailyStallBought) : {};

const view = (day: string, bought: Record<string, number>): StallItem[] =>
  stallFor(day).map((x) => ({ ...x, bought: bought[x.ingredientId] ?? 0, max: STALL.perType }));

/** Sạp nguyên liệu ngày */
export async function GET() {
  await connection();
  return handle(async () => {
    const user = await requireGameUser();
    limit(`sap:get:${user.id}`, 60);
    const r = await ensureRestaurant(user.id);
    const day = vnDayKey(new Date());
    return Response.json({ day, items: view(day, boughtToday(r, day)) }, { headers: { "Cache-Control": "private, no-store" } });
  });
}

const schema = z.object({ ingredientId: z.string().min(1).max(40), qty: z.number().int().min(1).max(3) });

/** Mua ở sạp: chỉ 4 món của hôm nay, tối đa 3 phần mỗi loại mỗi ngày (giờ Việt Nam) */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`sap:${user.id}`, 30);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) throw new GameError("Dữ liệu không hợp lệ");
    const { ingredientId, qty } = parsed.data;
    const out = await withRestaurant(user.id, async (tx, r) => {
      const day = vnDayKey(new Date());
      const item = stallFor(day).find((x) => x.ingredientId === ingredientId);
      if (!item) throw new GameError("Sạp hôm nay không bán món này");
      const bought = boughtToday(r, day);
      const have = bought[ingredientId] ?? 0;
      if (have + qty > STALL.perType) throw new GameError(`Mỗi loại chỉ mua tối đa ${STALL.perType} phần mỗi ngày`);
      const price = item.price * qty;
      if (r.coins < price) throw new GameError(`Cần ${price} vàng`);
      const nextBought = { ...bought, [ingredientId]: have + qty };
      await tx.gameRestaurant.update({
        where: { id: r.id },
        data: {
          coins: { decrement: price },
          ingredients: json(addPantry(parsePantry(r.ingredients), { [ingredientId]: qty })),
          dailyStallDate: day,
          dailyStallBought: json(nextBought),
        },
      });
      return { ...(await liveState(tx, r.id)), items: view(day, nextBought) };
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
