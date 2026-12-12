import { connection } from "next/server";
import { z } from "zod";
import { FURNITURE } from "@/game/data/furniture";
import { RARE_INGREDIENTS } from "@/game/data/ingredients";
import { ACHIEVEMENT_BY_ID, DAILY_QUESTS, DIAMOND_CHEST, TUTORIAL_DONE, TUTORIAL_STEPS } from "@/game/data/quests";
import type { DailyReward } from "@/game/data/types";
import { addPantry, newUid, parsePantry } from "@/game/engine/rules";
import { db } from "@/lib/db";
import { INGREDIENTS } from "@/game/data/ingredients";
import { friendCount, parseStats, questsView, recordEvents, todayQuests } from "@/game/server/quests";
import { GameError, ensureRestaurant, handle, json, limit, liveState, parseInventory, progress, readJson, requireGameUser, withRestaurant } from "@/game/server/restaurant";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("tutorial") }),
  z.object({ action: z.literal("tutorial_skip") }),
  z.object({ action: z.literal("quest"), questId: z.string().max(20) }),
  z.object({ action: z.literal("chest") }),
  z.object({ action: z.literal("achievement"), id: z.string().max(40) }),
]);

/** Hướng dẫn, nhiệm vụ hằng ngày và thành tựu (đồng thời mở khoá thành tựu vừa đạt) */
export async function GET() {
  await connection();
  return handle(async () => {
    const user = await requireGameUser();
    limit(`quest:get:${user.id}`, 60);
    const base = await ensureRestaurant(user.id);
    const now = new Date();
    const r = await withRestaurant(user.id, async (tx) => {
      await recordEvents(tx, base.id, {}, now);
      return tx.gameRestaurant.findUniqueOrThrow({ where: { id: base.id } });
    });
    return Response.json({ quests: questsView(r, await friendCount(db, user.id), now) }, { headers: { "Cache-Control": "private, no-store" } });
  });
}

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

/**
 * Nhận thưởng: bước hướng dẫn đã xong (quà nhỏ), bỏ qua hướng dẫn, nhiệm vụ ngày đã đủ,
 * Rương Kim Cương (xong cả 5 nhiệm vụ: +250 vàng, 2 nguyên liệu hiếm), thành tựu (vàng hoặc đồ độc quyền vào kho).
 */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`quest:${user.id}`, 30);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) throw new GameError("Dữ liệu không hợp lệ");
    const body = parsed.data;
    const out = await withRestaurant(user.id, async (tx, r) => {
      const now = new Date();
      const stats = parseStats(r.stats);
      const reward: DailyReward & { item?: string } = { coins: 0, exp: 0, ingredients: [] };
      switch (body.action) {
        case "tutorial_skip":
          await tx.gameRestaurant.update({ where: { id: r.id }, data: { tutorialStep: TUTORIAL_DONE, stats: json({ ...stats, tutReady: false }) } });
          break;
        case "tutorial": {
          const step = TUTORIAL_STEPS[r.tutorialStep];
          if (!step || !stats.tutReady) throw new GameError("Bước này chưa xong");
          reward.coins = step.coins;
          await tx.gameRestaurant.update({
            where: { id: r.id },
            data: { tutorialStep: r.tutorialStep + 1, coins: { increment: step.coins }, stats: json({ ...stats, tutReady: false, tutServe: 0 }) },
          });
          break;
        }
        case "quest": {
          const def = DAILY_QUESTS.find((q) => q.id === body.questId);
          if (!def) throw new GameError("Nhiệm vụ không tồn tại");
          const q = todayQuests(r, now);
          if (q.claimed.includes(def.id)) throw new GameError("Đã nhận thưởng nhiệm vụ này");
          if (q.progress[def.id] < def.goal) throw new GameError("Nhiệm vụ chưa xong");
          const p = progress(r, def.exp, now);
          reward.coins = def.coins;
          reward.exp = def.exp;
          await tx.gameRestaurant.update({ where: { id: r.id }, data: { coins: { increment: def.coins }, questClaimed: [...q.claimed, def.id], ...p.data } });
          break;
        }
        case "chest": {
          const q = todayQuests(r, now);
          if (q.claimed.includes(DIAMOND_CHEST.id)) throw new GameError("Hôm nay đã mở Rương Kim Cương");
          if (DAILY_QUESTS.some((d) => q.progress[d.id] < d.goal)) throw new GameError("Xong cả 5 nhiệm vụ để mở rương");
          const got: Record<string, number> = {};
          for (let i = 0; i < DIAMOND_CHEST.rare; i++) {
            const id = pick(RARE_INGREDIENTS);
            got[id] = (got[id] ?? 0) + 1;
          }
          reward.coins = DIAMOND_CHEST.coins;
          reward.ingredients = Object.entries(got).map(([id, qty]) => ({ id, name: INGREDIENTS[id]?.name ?? id, qty }));
          await tx.gameRestaurant.update({
            where: { id: r.id },
            data: { coins: { increment: DIAMOND_CHEST.coins }, gems: { increment: DIAMOND_CHEST.gems }, questClaimed: [...q.claimed, DIAMOND_CHEST.id], ingredients: json(addPantry(parsePantry(r.ingredients), got)) },
          });
          break;
        }
        case "achievement": {
          const def = ACHIEVEMENT_BY_ID[body.id];
          if (!def) throw new GameError("Thành tựu không tồn tại");
          if (!r.achievements.includes(def.id)) throw new GameError("Thành tựu chưa mở khoá");
          if (stats.achClaimed.includes(def.id)) throw new GameError("Đã nhận thưởng thành tựu này");
          const inventory = parseInventory(r.inventory);
          if (def.item && FURNITURE[def.item]) {
            inventory.push({ uid: newUid("x"), itemId: def.item });
            reward.item = def.item;
          }
          reward.coins = def.coins ?? 0;
          await tx.gameRestaurant.update({
            where: { id: r.id },
            data: { coins: { increment: reward.coins }, inventory: json(inventory), stats: json({ ...stats, achClaimed: [...stats.achClaimed, def.id] }) },
          });
          break;
        }
      }
      return { ...(await liveState(tx, r.id)), reward };
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
