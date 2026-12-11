import { z } from "zod";
import { COMMON_INGREDIENTS, INGREDIENTS, RARE_INGREDIENTS } from "@/game/data/ingredients";
import { QUIZ_PER_DAY } from "@/game/data/levels";
import { quizFor, shuffledOrder } from "@/game/data/quiz";
import type { DailyReward } from "@/game/data/types";
import { addPantry, parsePantry, vnDayKey, vnDayStart } from "@/game/engine/rules";
import { recordEvents } from "@/game/server/quests";
import { GameError, handle, json, limit, liveState, progress, quizLeft, readJson, requireGameUser, withRestaurant } from "@/game/server/restaurant";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("gift"), boxIndex: z.union([z.literal(0), z.literal(1), z.literal(2)]).default(0) }),
  z.object({ action: z.literal("quiz") }),
  z.object({ action: z.literal("answer"), qid: z.string().max(20), choice: z.number().int().min(0).max(3) }),
]);

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

const rewardList = (d: Record<string, number>) => Object.entries(d).map(([id, qty]) => ({ id, name: INGREDIENTS[id]?.name ?? id, qty }));
const rand = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

/** Ba hộp quà bí mật: nhiều vàng / nhiều đồ hiếm / cân bằng, xáo thứ tự */
function mysteryBoxes(): { reward: DailyReward; got: Record<string, number> }[] {
  const make = (coins: number, rare: number, common: number) => {
    const got: Record<string, number> = {};
    for (let i = 0; i < rare; i++) {
      const id = pick(RARE_INGREDIENTS);
      got[id] = (got[id] ?? 0) + 1;
    }
    if (common) {
      const id = pick(COMMON_INGREDIENTS);
      got[id] = (got[id] ?? 0) + common;
    }
    return { reward: { coins, exp: 0, ingredients: rewardList(got) }, got };
  };
  const boxes = [make(rand(180, 320), 0, 3), make(rand(50, 90), 2, 2), make(rand(80, 200), 1, 3)];
  for (let i = boxes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [boxes[i], boxes[j]] = [boxes[j], boxes[i]];
  }
  return boxes;
}

/**
 * Hộp quà bí mật mỗi ngày (giờ Việt Nam): chọn 1 trong 3 hộp (nhiều vàng, nhiều đồ hiếm, cân bằng);
 * trả về hộp đã chọn và nội dung 2 hộp còn lại để lật mở.
 * Đố vui ẩm thực: 3 câu mỗi ngày, câu hỏi cố định theo người chơi + ngày (server kiểm đáp án, không gửi đáp án xuống máy).
 */
export async function POST(req: Request) {
  return handle(async () => {
    const user = await requireGameUser();
    limit(`daily:${user.id}`, 30);
    const parsed = schema.safeParse(await readJson(req));
    if (!parsed.success) throw new GameError("Dữ liệu không hợp lệ");
    const body = parsed.data;
    const out = await withRestaurant(user.id, async (tx, r) => {
      const now = new Date();
      const day = vnDayKey(now);
      const done = r.dailyQuizDate === day ? r.dailyQuizCount : 0;

      if (body.action === "gift") {
        if (r.lastDailyAt && r.lastDailyAt >= vnDayStart(now)) throw new GameError("Hôm nay đã mở quà rồi, mai quay lại nhé");
        const boxes = mysteryBoxes();
        const { reward, got } = boxes[body.boxIndex];
        await tx.gameRestaurant.update({
          where: { id: r.id },
          data: { lastDailyAt: now, coins: { increment: reward.coins }, ingredients: json(addPantry(parsePantry(r.ingredients), got)) },
        });
        await recordEvents(tx, r.id, { tut: "daily" }, now);
        return { ...(await liveState(tx, r.id)), reward, boxes: boxes.map((b) => b.reward), picked: body.boxIndex };
      }

      if (done >= QUIZ_PER_DAY) throw new GameError("Hết lượt đố vui hôm nay, mai quay lại nhé");
      const q = quizFor(user.id, day, done);
      const order = shuffledOrder(q, `${user.id}|${day}`);

      if (body.action === "quiz") {
        return {
          question: { id: q.id, question: q.question, options: order.map((i) => q.options[i]), index: done + 1, total: QUIZ_PER_DAY },
          quizLeft: QUIZ_PER_DAY - done,
        };
      }

      // Câu đã đổi (hai tab trả lời cùng lúc): không tính
      if (body.qid !== q.id) throw new GameError("Câu hỏi đã đổi, mở lại đố vui nhé");
      const correct = order[body.choice] === q.answer;
      const got: Record<string, number> = {};
      let coins = 0;
      let exp = 0;
      if (correct) {
        coins = 40;
        exp = 10;
        if (Math.random() < 0.35) got[pick(RARE_INGREDIENTS)] = 1;
        else got[pick(COMMON_INGREDIENTS)] = 3;
      }
      const p = progress(r, exp, now);
      const updated = await tx.gameRestaurant.update({
        where: { id: r.id },
        data: {
          dailyQuizDate: day,
          dailyQuizCount: done + 1,
          coins: { increment: coins },
          ingredients: json(addPantry(parsePantry(r.ingredients), got)),
          ...p.data,
        },
      });
      await recordEvents(tx, r.id, { tut: "daily" }, now);
      const reward: DailyReward = { coins, exp, ingredients: rewardList(got) };
      return {
        ...(await liveState(tx, r.id)),
        correct,
        answer: order.indexOf(q.answer),
        reward,
        levelUp: p.levelUp,
        quizLeft: quizLeft(updated, now),
      };
    });
    return Response.json({ ...out, now: Date.now() });
  });
}
