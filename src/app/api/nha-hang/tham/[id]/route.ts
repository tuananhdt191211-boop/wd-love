import { connection } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { COMMON_INGREDIENTS, INGREDIENTS } from "@/game/data/ingredients";
import { GUESTBOOK, VISIT_REWARD } from "@/game/data/levels";
import { RECIPES, dishExp, sellPrice } from "@/game/data/recipes";
import type { GuestbookEntry, VisitAction, VisitDTO } from "@/game/data/types";
import { PILE_PREFIX, addPantry, parseMastery, parsePantry, vnDayKey, vnDayStart } from "@/game/engine/rules";
import { recordEvents } from "@/game/server/quests";
import {
  GameError,
  handle,
  json,
  limit,
  liveState,
  progress,
  readJson,
  requireGameUser,
  restaurantView,
  shortName,
  slotView,
  staffView,
  ensureRestaurant,
  sweptToday,
  withTwoRestaurants,
} from "@/game/server/restaurant";

async function guestbookOf(hostRestaurantId: string, viewerRestaurantId: string): Promise<GuestbookEntry[]> {
  const rows = await db.gameGuestbook.findMany({ where: { hostRestaurantId }, orderBy: { createdAt: "desc" }, take: 30 });
  return rows.map((g) => ({
    id: g.id,
    authorName: g.authorName,
    authorRestaurantId: g.authorRestaurantId,
    message: g.message,
    createdAt: g.createdAt.getTime(),
    mine: g.authorRestaurantId === viewerRestaurantId,
  }));
}

/** Hôm nay người viết còn được ghi vào sổ của quán này không */
async function canWrite(hostRestaurantId: string, authorRestaurantId: string, now: Date) {
  const n = await db.gameGuestbook.count({ where: { hostRestaurantId, authorRestaurantId, createdAt: { gte: vnDayStart(now) } } });
  return n < GUESTBOOK.perDay;
}

async function findHost(id: string) {
  const host = await db.gameRestaurant.findUnique({ where: { id }, include: { user: { select: { name: true, blockedAt: true } } } });
  if (!host || host.user.blockedAt) throw new GameError("Không tìm thấy quán", 404);
  return host;
}

async function doneToday(visitorId: string, hostId: string, now: Date) {
  const logs = await db.gameVisitLog.findMany({ where: { visitorId, hostId, dayKey: vnDayKey(now) }, select: { action: true } });
  return logs.map((l) => l.action as VisitAction);
}

/** Xem quán khác (chế độ khách tham quan, chỉ đọc) kèm sổ lưu bút; xem quán mình thì chỉ để đọc sổ */
export async function GET(_req: Request, ctx: RouteContext<"/api/nha-hang/tham/[id]">) {
  await connection();
  return handle(async () => {
    const user = await requireGameUser();
    limit(`visit:${user.id}`, 60);
    const { id } = await ctx.params;
    const host = await findHost(id);
    const now = new Date();
    const me = await ensureRestaurant(user.id);
    const [slots, staff, done, swept, friend, guestbook, writable] = await Promise.all([
      db.gameCookSlot.findMany({ where: { restaurantId: host.id } }),
      db.gameStaff.findMany({ where: { restaurantId: host.id }, orderBy: { id: "asc" } }),
      doneToday(user.id, host.userId, now),
      sweptToday(host.userId, now),
      db.gameFriend.findUnique({ where: { userId_friendId: { userId: user.id, friendId: host.userId } }, select: { status: true } }),
      guestbookOf(host.id, me.id),
      canWrite(host.id, me.id, now),
    ]);
    const view = restaurantView(host);
    const dto: VisitDTO = {
      now: now.getTime(),
      restaurant: {
        id: view.id,
        name: view.name,
        level: view.level,
        popularity: view.popularity,
        gridSize: view.gridSize,
        wallTheme: view.wallTheme,
        floorTheme: view.floorTheme,
        menuIds: view.menuIds,
        layout: view.layout,
        dishMastery: view.dishMastery,
        dishOfDayId: view.dishOfDayId,
        decorScore: view.decorScore,
        exterior: view.exterior,
        floors: view.floors,
        layoutFloor2: view.layoutFloor2,
        floorTiles: view.floorTiles,
        floorTilesFloor2: view.floorTilesFloor2,
      },
      owner: shortName(host.user.name),
      hostUserId: host.userId,
      // Chỉ cho xem món trên quầy và bếp đang nấu, không lộ gì khác
      cookSlots: slots.map(slotView),
      staff: staff.map((x) => staffView(x)),
      doneToday: host.userId === user.id ? ["CLEAN", "SWEEP", "EAT"] : done,
      swept,
      isFriend: friend?.status === "ACCEPTED",
      guestbook,
      canWrite: host.userId !== user.id && writable,
    };
    return Response.json(dto, { headers: { "Cache-Control": "private, no-store" } });
  });
}

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.enum(["CLEAN", "SWEEP", "EAT"]) }),
  z.object({ action: z.literal("GUESTBOOK"), message: z.string().max(400) }),
  z.object({ action: z.literal("GUESTBOOK_DELETE"), entryId: z.string().min(1).max(40) }),
]);

/**
 * Giúp quán khác, mỗi việc 1 lần / quán / ngày:
 * CLEAN dọn bàn (+35 vàng mình, +25 vàng chủ quán), SWEEP quét vỉa hè (+20 vàng, hết rác trước quán),
 * EAT ăn thử một suất trên quầy (chủ quán được tiền món, mình được EXP + 1 nguyên liệu thường).
 */
export async function POST(req: Request, ctx: RouteContext<"/api/nha-hang/tham/[id]">) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`help:${user.id}`, 30);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) throw new GameError("Dữ liệu không hợp lệ");
    const body = parsed.data;
    const { id } = await ctx.params;
    const hostRow = await findHost(id);
    const me = await ensureRestaurant(user.id);

    // Sổ lưu bút: chủ quán xoá lời bất kỳ trong sổ mình, người viết xoá lời của mình
    if (body.action === "GUESTBOOK_DELETE") {
      const entry = await db.gameGuestbook.findUnique({ where: { id: body.entryId } });
      if (!entry || entry.hostRestaurantId !== hostRow.id) throw new GameError("Không tìm thấy lời nhắn");
      if (hostRow.userId !== user.id && entry.authorRestaurantId !== me.id) throw new GameError("Bạn không xoá được lời nhắn này", 403);
      await db.gameGuestbook.delete({ where: { id: entry.id } });
      return Response.json({ guestbook: await guestbookOf(hostRow.id, me.id), canWrite: hostRow.userId !== user.id && (await canWrite(hostRow.id, me.id, new Date())) });
    }
    if (hostRow.userId === user.id) throw new GameError("Đây là quán của bạn");
    if (body.action === "GUESTBOOK") {
      limit(`guestbook:${user.id}`, 6);
      const message = body.message.replace(/\s+/g, " ").trim();
      if (message.length < 1 || message.length > GUESTBOOK.maxLength) throw new GameError(`Lời nhắn dài 1–${GUESTBOOK.maxLength} ký tự`);
      const now = new Date();
      if (!(await canWrite(hostRow.id, me.id, now))) throw new GameError(`Mỗi ngày viết tối đa ${GUESTBOOK.perDay} lời ở một quán`);
      await db.$transaction(async (tx) => {
        await tx.gameGuestbook.create({ data: { hostRestaurantId: hostRow.id, authorRestaurantId: me.id, authorName: shortName(user.name), message } });
        const old = await tx.gameGuestbook.findMany({ where: { hostRestaurantId: hostRow.id }, orderBy: { createdAt: "desc" }, skip: GUESTBOOK.keep, select: { id: true } });
        if (old.length) await tx.gameGuestbook.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });
      });
      return Response.json({ guestbook: await guestbookOf(hostRow.id, me.id), canWrite: await canWrite(hostRow.id, me.id, now) });
    }
    const { action } = body;

    const out = await withTwoRestaurants(user.id, hostRow.userId, async (tx, me, host) => {
      const now = new Date();
      const dayKey = vnDayKey(now);
      const key = { visitorId: user.id, hostId: host.userId, action, dayKey };
      if (await tx.gameVisitLog.findUnique({ where: { visitorId_hostId_action_dayKey: key }, select: { id: true } }))
        throw new GameError("Hôm nay bạn đã làm việc này ở quán này rồi");

      let message = "";
      if (action === "EAT") {
        const menu = new Set(host.menuIds);
        const piles = (await tx.gameCookSlot.findMany({ where: { restaurantId: host.id, stoveUid: { startsWith: PILE_PREFIX }, servingsLeft: { gt: 0 } } })).filter(
          (p) => RECIPES[p.recipeId] && menu.has(p.recipeId),
        );
        if (!piles.length) throw new GameError("Quầy đang hết món, ghé lại sau nhé");
        const pile = piles[Math.floor(Math.random() * piles.length)];
        const recipe = RECIPES[pile.recipeId];
        const hostLevel = parseMastery(host.dishMastery)[recipe.id] ?? 0;
        if (pile.servingsLeft <= 1) await tx.gameCookSlot.delete({ where: { id: pile.id } });
        else await tx.gameCookSlot.update({ where: { id: pile.id }, data: { servingsLeft: pile.servingsLeft - 1 } });
        await tx.gameRestaurant.update({ where: { id: host.id }, data: { coins: { increment: sellPrice(recipe, hostLevel) } } });
        const exp = dishExp(recipe, hostLevel) * 2;
        const gift = COMMON_INGREDIENTS[Math.floor(Math.random() * COMMON_INGREDIENTS.length)];
        const p = progress(me, exp, now);
        await tx.gameRestaurant.update({ where: { id: me.id }, data: { ingredients: json(addPantry(parsePantry(me.ingredients), { [gift]: 1 })), ...p.data } });
        message = `Ăn ${recipe.name}: +${exp} EXP, +1 ${INGREDIENTS[gift]?.name ?? gift}`;
      } else {
        const reward = VISIT_REWARD[action];
        await tx.gameRestaurant.update({ where: { id: me.id }, data: { coins: { increment: reward.visitor } } });
        if (reward.host) await tx.gameRestaurant.update({ where: { id: host.id }, data: { coins: { increment: reward.host } } });
        message = action === "CLEAN" ? `Dọn bàn giúp: +${reward.visitor} vàng` : `Quét vỉa hè: +${reward.visitor} vàng`;
      }
      await tx.gameVisitLog.create({ data: key });
      const done = await tx.gameVisitLog.findMany({ where: { visitorId: user.id, hostId: host.userId, dayKey }, select: { action: true } });
      // Nhiệm vụ "Phụ quán 2 bạn bè": số quán khác nhau đã giúp hôm nay
      const helped = await tx.gameVisitLog.findMany({ where: { visitorId: user.id, dayKey }, distinct: ["hostId"], select: { hostId: true } });
      await recordEvents(tx, me.id, { set: { help: helped.length }, tut: "visit" }, now);
      return { ...(await liveState(tx, me.id)), message, doneToday: done.map((d) => d.action as VisitAction) };
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
