import { RARE_INGREDIENTS } from "./ingredients";
import { RECIPE_LIST, RECIPES } from "./recipes";

export type DeliveryTier = "normal" | "express" | "vip";

export interface DeliveryItem {
  recipeId: string;
  qty: number;
}

export interface DeliveryOrder {
  id: string;
  tier: DeliveryTier;
  customerName: string;
  district: string;
  items: DeliveryItem[];
  rewardCoins: number;
  rewardExp: number;
  rewardIngredients: Record<string, number>;
  rewardGems: number;
  expiresAt: number;
  completed?: boolean;
}

export interface DeliveryState {
  orders: DeliveryOrder[];
  completedTotal: number;
  lastRefreshAt: number;
}

export const DELIVERY_REFRESH_COST = 50;

const CUSTOMERS = [
  "Văn phòng Phố Huế",
  "Nhóm bạn Hoàn Kiếm",
  "Chị Lan — Tây Hồ",
  "Anh Minh — Cầu Giấy",
  "Tiệc trưa Studio",
  "Gia đình bác Hùng",
  "Food Reviewer Hà Nội",
  "Đội dev làm đêm",
  "Khách sạn Phố Cổ",
  "Hội chị em Trà Chanh",
];

const DISTRICTS = [
  "Phố Cổ · 1.2 km",
  "Hoàn Kiếm · 1.8 km",
  "Ba Đình · 2.4 km",
  "Tây Hồ · 3.1 km",
  "Đống Đa · 2.0 km",
  "Cầu Giấy · 3.5 km",
];

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min: number, max: number) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function makeOrder(tier: DeliveryTier, level: number, now: number, idx: number): DeliveryOrder {
  const unlocked = RECIPE_LIST.filter((r) => r.unlockLevel <= Math.max(1, level));
  const pool = unlocked.length > 0 ? unlocked : RECIPE_LIST.slice(0, 3);

  const itemCount =
    tier === "normal"
      ? Math.min(pool.length, Math.random() < 0.5 ? 1 : 2)
      : tier === "express"
        ? Math.min(pool.length, 2)
        : Math.min(pool.length, pool.length >= 3 ? 3 : pool.length);

  // Chọn ngẫu nhiên không trùng món
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, itemCount);

  const items: DeliveryItem[] = shuffled.map((r) => {
    const qty =
      tier === "normal" ? randInt(2, 4) : tier === "express" ? randInt(3, 5) : randInt(3, 6);
    return { recipeId: r.id, qty };
  });

  const mult = tier === "normal" ? 1.35 : tier === "express" ? 1.5 : 1.65;
  let baseCoins = 0;
  let baseExp = 0;
  for (const it of items) {
    const r = RECIPES[it.recipeId];
    if (!r) continue;
    baseCoins += r.baseSellCoins * it.qty;
    baseExp += r.baseExp * it.qty;
  }

  const rewardIngredients: Record<string, number> = {};
  if (tier === "express" && RARE_INGREDIENTS.length > 0) {
    const ing = pick(RARE_INGREDIENTS);
    rewardIngredients[ing] = 1;
  } else if (tier === "vip" && RARE_INGREDIENTS.length > 0) {
    for (let k = 0; k < 2; k++) {
      const ing = pick(RARE_INGREDIENTS);
      rewardIngredients[ing] = (rewardIngredients[ing] ?? 0) + 1;
    }
  }

  const ttlMs =
    tier === "normal" ? 20 * 60_000 : tier === "express" ? 12 * 60_000 : 30 * 60_000;

  return {
    id: `dlv_${now}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    tier,
    customerName: pick(CUSTOMERS),
    district: pick(DISTRICTS),
    items,
    rewardCoins: Math.max(25, Math.round(baseCoins * mult)),
    rewardExp: Math.max(4, Math.round(baseExp * 1.25)),
    rewardIngredients,
    rewardGems: tier === "vip" ? 1 : 0,
    expiresAt: now + ttlMs,
    completed: false,
  };
}

export function generateDeliveryBatch(level: number, now = Date.now()): DeliveryOrder[] {
  return [
    makeOrder("normal", level, now, 1),
    makeOrder("express", level, now, 2),
    makeOrder("vip", level, now, 3),
  ];
}

/** Chuẩn hóa trạng thái đơn giao hàng từ cột JSON stats, tự bổ sung đơn hết hạn */
export function ensureDeliveryState(raw: unknown, level: number, now = Date.now()): DeliveryState {
  const prev = (raw && typeof raw === "object" ? raw : {}) as Partial<DeliveryState>;
  const completedTotal = typeof prev.completedTotal === "number" ? prev.completedTotal : 0;
  const lastRefreshAt = typeof prev.lastRefreshAt === "number" ? prev.lastRefreshAt : now;
  const tiers: DeliveryTier[] = ["normal", "express", "vip"];

  const existing = Array.isArray(prev.orders) ? prev.orders : [];
  const orders: DeliveryOrder[] = tiers.map((tier, idx) => {
    const found = existing.find((o) => o && o.tier === tier);
    if (!found || found.completed || found.expiresAt <= now) {
      return makeOrder(tier, level, now, idx + 1);
    }
    return found;
  });

  return { orders, completedTotal, lastRefreshAt };
}
