import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/dal";
import { hit } from "@/lib/rate-limit";
import { FURNITURE } from "../data/furniture";
import { levelDef, levelForExp, OFFLINE_MAX_HOURS } from "../data/levels";
import { RECIPES } from "../data/recipes";
import type { CookSlotView, GameStateDTO, InventoryItem, NeighborView, OfflineReport, PlacedItem, RestaurantView, Rot, StaffView } from "../data/types";
import { DEFAULT_MENU, counterCapacity, defaultLayout, growLayout, isPile, pileUid, vnDayStart } from "../engine/rules";

/**
 * Phần server của mini game: tạo quán, khoá hàng khi ghi, tính thu nhập lúc vắng mặt, lên cấp.
 * Chỉ /api/nha-hang/** dùng file này. Mọi số vàng/EXP đều do server quyết định.
 */

export class GameError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

type Tx = Prisma.TransactionClient;
type RestaurantRow = NonNullable<Awaited<ReturnType<typeof db.gameRestaurant.findUnique>>>;
type SlotRow = Awaited<ReturnType<typeof db.gameCookSlot.findMany>>[number];
type StaffRow = Awaited<ReturnType<typeof db.gameStaff.findMany>>[number];

/** Như requireUser() nhưng trả lỗi JSON 401 thay vì chuyển trang (route handler gọi bằng fetch) */
export async function requireGameUser() {
  const user = await getCurrentUser();
  if (!user) throw new GameError("Đăng nhập để mở quán", 401);
  return user;
}

export function limit(key: string, max: number, windowMs = 60_000) {
  if (!hit(`game:${key}`, max, windowMs)) throw new GameError("Thao tác nhanh quá, thử lại sau ít giây", 429);
}

/** Bọc route handler: GameError → JSON lỗi đúng mã */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof GameError) return Response.json({ error: e.message }, { status: e.status });
    console.error("[nha-hang]", e);
    return Response.json({ error: "Có lỗi, thử lại sau" }, { status: 500 });
  }
}

export async function readJson(req: Request) {
  return req.json().catch(() => null) as Promise<unknown>;
}

export const json = (v: unknown) => v as Prisma.InputJsonValue;

/* ───────── Đọc JSON trong DB an toàn ───────── */

export function parseLayout(v: unknown): PlacedItem[] {
  if (!Array.isArray(v)) return [];
  const out: PlacedItem[] = [];
  for (const x of v) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    if (typeof o.uid !== "string" || typeof o.itemId !== "string" || !FURNITURE[o.itemId]) continue;
    const gx = Number(o.gx);
    const gy = Number(o.gy);
    const rot = Number(o.rot);
    if (!Number.isInteger(gx) || !Number.isInteger(gy)) continue;
    out.push({ uid: o.uid, itemId: o.itemId, gx, gy, rot: ([0, 1, 2, 3].includes(rot) ? rot : 0) as Rot });
  }
  return out;
}

export function parseInventory(v: unknown): InventoryItem[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((x) => {
    const o = x as Record<string, unknown> | null;
    return o && typeof o.uid === "string" && typeof o.itemId === "string" && FURNITURE[o.itemId] ? [{ uid: o.uid, itemId: o.itemId }] : [];
  });
}

/* ───────── Chuyển sang dữ liệu gửi client ───────── */

export function restaurantView(r: RestaurantRow): RestaurantView {
  return {
    id: r.id,
    name: r.name,
    coins: r.coins,
    exp: r.exp,
    level: r.level,
    popularity: r.popularity,
    gridSize: r.gridSize,
    wallTheme: r.wallTheme,
    floorTheme: r.floorTheme,
    menuIds: r.menuIds.filter((id) => RECIPES[id]),
    layout: parseLayout(r.layout),
    inventory: parseInventory(r.inventory),
  };
}

export const slotView = (s: SlotRow): CookSlotView => ({
  stoveUid: s.stoveUid,
  recipeId: s.recipeId,
  status: s.status === "READY" ? "READY" : "COOKING",
  startedAt: s.startedAt.getTime(),
  finishAt: s.finishAt.getTime(),
  servingsLeft: s.servingsLeft,
});

export const staffView = (s: StaffRow): StaffView => ({
  id: s.id,
  role: s.role === "CHEF" ? "CHEF" : "WAITER",
  name: s.name,
  outfitColor: s.outfitColor,
  energy: s.energy,
  status: s.status === "RESTING" ? "RESTING" : "WORKING",
  speedLevel: s.speedLevel,
  friend: !!s.friendUserId,
});

/** Tên gọi ngắn (tên riêng, chữ cuối) để hiện cho người chơi khác */
export function shortName(name: string | null | undefined) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  return parts.length ? parts[parts.length - 1].slice(0, 20) : "Bạn bếp";
}

/* ───────── Tạo quán & khoá ───────── */

const STAFF_NAMES = ["Tèo", "Bống", "Su", "Mít", "Na", "Cốm", "Bơ", "Tũn", "Xoài", "Khoai", "Ổi", "Gạo"];
export const randomStaffName = () => STAFF_NAMES[Math.floor(Math.random() * STAFF_NAMES.length)];
export const OUTFITS = ["#f43f5e", "#f97316", "#0ea5e9", "#22c55e", "#a855f7", "#eab308", "#14b8a6"];

/** Quán của người chơi; lần đầu thì dựng quán mặc định (1 đầu bếp + 1 phục vụ, 2 món cấp 1) */
export async function ensureRestaurant(userId: string) {
  const found = await db.gameRestaurant.findUnique({ where: { userId } });
  if (found) return found;
  try {
    return await db.gameRestaurant.create({
      data: {
        userId,
        menuIds: DEFAULT_MENU,
        layout: json(defaultLayout()),
        inventory: json([]),
        staff: {
          create: [
            { role: "CHEF", name: "Tèo", outfitColor: "#f43f5e" },
            { role: "WAITER", name: "Bống", outfitColor: "#0ea5e9" },
          ],
        },
      },
    });
  } catch {
    // Hai yêu cầu đầu tiên chạy song song: bản kia đã tạo
    const again = await db.gameRestaurant.findUnique({ where: { userId } });
    if (again) return again;
    throw new GameError("Không tạo được quán, thử lại", 500);
  }
}

/** Chạy `fn` trong transaction với hàng quán đã khoá (SELECT … FOR UPDATE) để hai yêu cầu không ghi đè nhau */
export async function withRestaurant<T>(userId: string, fn: (tx: Tx, r: RestaurantRow) => Promise<T>): Promise<T> {
  const base = await ensureRestaurant(userId);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "GameRestaurant" WHERE id = ${base.id} FOR UPDATE`;
    const r = await tx.gameRestaurant.findUniqueOrThrow({ where: { id: base.id } });
    return fn(tx, r);
  });
}

/* ───────── Cập nhật theo thời gian ───────── */

const REST_MS_PER_POINT = 18_000;

/** Nhân viên nghỉ hồi năng lượng theo thời gian (1 điểm / 18 giây) */
async function recoverResting(tx: Tx, restaurantId: string, now: Date) {
  const resting = await tx.gameStaff.findMany({ where: { restaurantId, status: "RESTING", energy: { lt: 100 } } });
  for (const s of resting) {
    const gain = Math.floor((now.getTime() - s.updatedAt.getTime()) / REST_MS_PER_POINT);
    if (gain >= 1) await tx.gameStaff.update({ where: { id: s.id }, data: { energy: Math.min(100, s.energy + gain) } });
  }
}

/** Cộng EXP, lên cấp và nới sàn nếu tới mốc */
export function progress(r: Pick<RestaurantRow, "exp" | "level" | "gridSize" | "layout">, addExp: number) {
  const exp = r.exp + addExp;
  const level = Math.max(r.level, levelForExp(exp));
  const gridSize = Math.max(r.gridSize, levelDef(level).gridSize);
  const layout = gridSize !== r.gridSize ? growLayout(parseLayout(r.layout), gridSize) : null;
  return { exp, level, gridSize, layout, levelUp: level > r.level };
}

/**
 * Đồng bộ khi mở game: mẻ đã tới giờ → READY, nhân viên nghỉ hồi sức,
 * và nếu vắng hơn 2 phút thì tính thu nhập thụ động (tối đa 4 giờ) từ số suất đang có trên quầy.
 */
export async function settle(tx: Tx, r: RestaurantRow, now: Date): Promise<{ r: RestaurantRow; offline: OfflineReport | null }> {
  await tx.gameCookSlot.updateMany({ where: { restaurantId: r.id, status: "COOKING", finishAt: { lte: now } }, data: { status: "READY" } });
  await recoverResting(tx, r.id, now);

  const away = now.getTime() - r.lastTickAt.getTime();
  if (away < 120_000) return { r, offline: null };
  const elapsedSec = Math.min(away, OFFLINE_MAX_HOURS * 3600_000) / 1000;

  const layout = parseLayout(r.layout);
  const slots = await tx.gameCookSlot.findMany({ where: { restaurantId: r.id } });
  const staff = await tx.gameStaff.findMany({ where: { restaurantId: r.id } });
  const working = (role: string) => staff.filter((s) => s.role === role && s.status === "WORKING" && s.energy > 0);

  // Đầu bếp còn sức thì đã bưng các mẻ chín ra quầy
  if (working("CHEF").length) {
    const cap = counterCapacity(layout);
    const piles = slots.filter(isPile);
    for (const s of slots.filter((x) => !isPile(x) && x.status === "READY")) {
      const recipe = RECIPES[s.recipeId];
      if (!recipe) continue;
      const pile = piles.find((p) => p.recipeId === s.recipeId);
      if (pile) {
        pile.servingsLeft += recipe.servings;
        await tx.gameCookSlot.update({ where: { id: pile.id }, data: { servingsLeft: pile.servingsLeft } });
        await tx.gameCookSlot.delete({ where: { id: s.id } });
      } else if (piles.length < cap) {
        const moved = await tx.gameCookSlot.update({ where: { id: s.id }, data: { stoveUid: pileUid(s.recipeId), servingsLeft: recipe.servings } });
        piles.push(moved);
      }
    }
  }

  // Phục vụ bán dần các suất trên quầy
  const waiters = working("WAITER");
  const menu = new Set(r.menuIds);
  const piles = (await tx.gameCookSlot.findMany({ where: { restaurantId: r.id, stoveUid: { startsWith: "ctr:" } } })).filter((p) => menu.has(p.recipeId));
  const energyBudget = Math.floor(waiters.reduce((s, w) => s + w.energy, 0) / 2);
  const factor = 0.25 + (r.popularity / 100) * 0.75;
  let capacity = Math.min(energyBudget, Math.floor((elapsedSec / 20) * waiters.length * factor));
  let served = 0;
  let coins = 0;
  let exp = 0;
  for (const p of piles) {
    if (capacity <= 0) break;
    const recipe = RECIPES[p.recipeId];
    if (!recipe) continue;
    const take = Math.min(capacity, p.servingsLeft);
    if (take <= 0) continue;
    capacity -= take;
    served += take;
    coins += take * recipe.sellCoins;
    exp += take * recipe.expReward;
    if (take >= p.servingsLeft) await tx.gameCookSlot.delete({ where: { id: p.id } });
    else await tx.gameCookSlot.update({ where: { id: p.id }, data: { servingsLeft: p.servingsLeft - take } });
  }
  // Năng lượng phục vụ giảm 2 điểm mỗi suất, chia đều
  let cost = served * 2;
  for (const w of waiters) {
    if (cost <= 0) break;
    const use = Math.min(w.energy, Math.ceil(cost / waiters.length));
    cost -= use;
    await tx.gameStaff.update({ where: { id: w.id }, data: { energy: w.energy - use } });
  }
  const p = progress(r, exp);
  const updated = await tx.gameRestaurant.update({
    where: { id: r.id },
    data: { coins: { increment: coins }, exp: p.exp, level: p.level, gridSize: p.gridSize, ...(p.layout ? { layout: json(p.layout) } : {}), lastTickAt: now },
  });
  return { r: updated, offline: served ? { minutes: Math.round(elapsedSec / 60), served, coins, exp } : null };
}

/* ───────── Toàn bộ trạng thái cho client ───────── */

export async function neighborsFor(r: Pick<RestaurantRow, "id">, now: Date): Promise<NeighborView[]> {
  const list = await db.gameRestaurant.findMany({
    where: { id: { not: r.id }, user: { blockedAt: null } },
    orderBy: { updatedAt: "desc" },
    take: 24,
    select: { id: true, name: true, level: true, popularity: true, user: { select: { name: true } } },
  });
  const helped = await db.gameVisitLog.findMany({
    where: { visitorRestaurantId: r.id, createdAt: { gte: vnDayStart(now) }, hostRestaurantId: { in: list.map((x) => x.id) } },
    select: { hostRestaurantId: true },
  });
  const done = new Set(helped.map((h) => h.hostRestaurantId));
  return list.map((x) => ({ id: x.id, name: x.name, owner: shortName(x.user.name), level: x.level, popularity: x.popularity, helpedToday: done.has(x.id) }));
}

export async function stateFor(r: RestaurantRow, now: Date, offline: OfflineReport | null): Promise<GameStateDTO> {
  const [slots, staff, neighbors] = await Promise.all([
    db.gameCookSlot.findMany({ where: { restaurantId: r.id } }),
    db.gameStaff.findMany({ where: { restaurantId: r.id }, orderBy: { id: "asc" } }),
    neighborsFor(r, now),
  ]);
  const hiredFriends = new Set(staff.map((s) => s.friendUserId).filter(Boolean));
  const friendRows = await db.gameRestaurant.findMany({
    where: { id: { in: neighbors.map((n) => n.id) } },
    select: { id: true, userId: true, name: true, user: { select: { name: true } } },
  });
  return {
    now: now.getTime(),
    restaurant: restaurantView(r),
    cookSlots: slots.map(slotView),
    staff: staff.map(staffView),
    neighbors,
    friends: friendRows.filter((f) => !hiredFriends.has(f.userId)).map((f) => ({ restaurantId: f.id, name: shortName(f.user.name), restaurant: f.name })),
    canClaimDaily: !r.lastDailyAt || r.lastDailyAt < vnDayStart(now),
    offline,
  };
}

/** Phần trạng thái hay đổi (sau nấu, thu, đồng bộ, nhân viên) */
export async function liveState(tx: Tx, restaurantId: string) {
  const [r, slots, staff] = await Promise.all([
    tx.gameRestaurant.findUniqueOrThrow({ where: { id: restaurantId } }),
    tx.gameCookSlot.findMany({ where: { restaurantId } }),
    tx.gameStaff.findMany({ where: { restaurantId }, orderBy: { id: "asc" } }),
  ]);
  return { restaurant: restaurantView(r), cookSlots: slots.map(slotView), staff: staff.map(staffView) };
}
