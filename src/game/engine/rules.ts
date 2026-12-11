import { FURNITURE, SELL_RATE } from "../data/furniture";
import { levelDef } from "../data/levels";
import { RECIPES } from "../data/recipes";
import { THEMES } from "../data/themes";
import type { CookSlotView, InventoryItem, PlacedItem } from "../data/types";

/**
 * Luật kinh tế dùng chung cho client (xem trước) và server (quyết định thật).
 * Không phụ thuộc DB hay PixiJS.
 */

export const PILE_PREFIX = "ctr:";
export const pileUid = (recipeId: string) => `${PILE_PREFIX}${recipeId}`;
export const isPile = (s: Pick<CookSlotView, "stoveUid">) => s.stoveUid.startsWith(PILE_PREFIX);

export const UID_RE = /^[A-Za-z0-9_-]{3,40}$/;

export function newUid(prefix = "i") {
  const rnd = Math.random().toString(36).slice(2, 10);
  return `${prefix}${Date.now().toString(36)}${rnd}`;
}

/** Tổng điểm trang trí của layout */
export const decorScore = (layout: readonly PlacedItem[]) => layout.reduce((s, i) => s + (FURNITURE[i.itemId]?.decorBonus ?? 0), 0);

/** Trần độ nổi tiếng: trang trí và cấp càng cao thì quán càng "nổi" được */
export const popularityCap = (level: number, layout: readonly PlacedItem[]) => Math.min(100, 55 + level * 2 + decorScore(layout));

/** Số loại món quầy bày được cùng lúc */
export const counterCapacity = (layout: readonly PlacedItem[]) =>
  layout.reduce((s, i) => s + (FURNITURE[i.itemId]?.kind === "counter" ? (FURNITURE[i.itemId]?.capacity ?? 1) : 0), 0);

export const isUnlockedRecipe = (id: string, level: number) => !!RECIPES[id] && RECIPES[id].unlockLevel <= level;

export const menuLimit = (level: number) => levelDef(level).maxMenu;

export interface Owned {
  layout: readonly PlacedItem[];
  inventory: readonly InventoryItem[];
  wallTheme: string;
  floorTheme: string;
}

export interface CostResult {
  ok: boolean;
  errors: string[];
  buy: number;
  refund: number;
  themes: number;
  /** Số vàng thay đổi (âm = phải trả) */
  delta: number;
  bought: string[];
  sold: string[];
}

/**
 * So đồ đang sở hữu (layout + kho) giữa trước và sau khi trang trí:
 * uid mới = mua (trừ giá), uid biến mất = bán (hoàn 50%), uid cũ không được đổi sang món khác.
 * Đổi gạch nền/tường trả giá của mẫu mới.
 */
export function layoutCost(prev: Owned, next: Owned, level: number): CostResult {
  const errors: string[] = [];
  const before = new Map<string, string>();
  for (const i of [...prev.layout, ...prev.inventory]) before.set(i.uid, i.itemId);
  const after = new Map<string, string>();
  for (const i of [...next.layout, ...next.inventory]) {
    if (!UID_RE.test(i.uid)) errors.push("Mã món đồ không hợp lệ.");
    if (after.has(i.uid)) errors.push("Một món đồ xuất hiện hai lần.");
    after.set(i.uid, i.itemId);
  }
  let buy = 0;
  let refund = 0;
  const bought: string[] = [];
  const sold: string[] = [];
  for (const [uid, itemId] of after) {
    const def = FURNITURE[itemId];
    if (!def) {
      errors.push("Có món đồ không còn trong danh mục.");
      continue;
    }
    const old = before.get(uid);
    if (old === undefined) {
      if (!def.buyable) errors.push(`${def.name} không bán trong cửa hàng.`);
      else if (def.unlockLevel > level) errors.push(`${def.name} mở ở cấp ${def.unlockLevel}.`);
      buy += def.price;
      bought.push(uid);
    } else if (old !== itemId) errors.push("Không thể đổi món đồ đã mua sang món khác.");
  }
  for (const [uid, itemId] of before) {
    if (after.has(uid)) continue;
    const def = FURNITURE[itemId];
    if (def && !def.sellable) {
      errors.push(`Không thể bán ${def.name}.`);
      continue;
    }
    refund += Math.floor((def?.price ?? 0) * SELL_RATE);
    sold.push(uid);
  }
  let themes = 0;
  for (const [key, label] of [
    ["wallTheme", "tường"],
    ["floorTheme", "nền"],
  ] as const) {
    if (next[key] === prev[key]) continue;
    const t = THEMES[next[key]];
    const kind = key === "wallTheme" ? "wall" : "floor";
    if (!t || t.kind !== kind) errors.push(`Mẫu ${label} không tồn tại.`);
    else if (t.unlockLevel > level) errors.push(`${t.name} mở ở cấp ${t.unlockLevel}.`);
    else themes += t.price;
  }
  return { ok: errors.length === 0, errors: [...new Set(errors)], buy, refund, themes, delta: refund - buy - themes, bought, sold };
}

/** Quán mới: 1 cửa, 1 bếp, 1 quầy, 2 bàn, 2 ghế, 1 bồn rửa, 1 chậu cây (sàn 8×8) */
export function defaultLayout(): PlacedItem[] {
  return [
    { uid: "door0", itemId: "door", gx: 3, gy: 7, rot: 0 },
    { uid: "stove0", itemId: "stove_basic", gx: 1, gy: 0, rot: 0 },
    { uid: "counter0", itemId: "counter_wood", gx: 3, gy: 0, rot: 0 },
    { uid: "trash0", itemId: "trash_bin", gx: 7, gy: 0, rot: 0 },
    { uid: "table0", itemId: "table_wood", gx: 2, gy: 4, rot: 0 },
    { uid: "chair0", itemId: "chair_wood", gx: 1, gy: 4, rot: 0 },
    { uid: "table1", itemId: "table_wood", gx: 5, gy: 4, rot: 0 },
    { uid: "chair1", itemId: "chair_wood", gx: 6, gy: 4, rot: 0 },
    { uid: "plant0", itemId: "plant_pot", gx: 0, gy: 6, rot: 0 },
  ];
}

export const DEFAULT_MENU = ["banh_mi_op_la", "tra_chanh_huong_duong"];

/** Sàn rộng ra (lên cấp): cửa dời ra hàng mặt tiền mới, đồ khác giữ nguyên chỗ */
export function growLayout(layout: readonly PlacedItem[], newSize: number): PlacedItem[] {
  return layout.map((i) => (FURNITURE[i.itemId]?.kind === "door" ? { ...i, gy: newSize - 1 } : i));
}

const VN_OFFSET = 7 * 3600_000;
/** Mốc 0 giờ (giờ Việt Nam) của ngày chứa `d` */
export const vnDayStart = (d: Date) => new Date(Math.floor((d.getTime() + VN_OFFSET) / 86_400_000) * 86_400_000 - VN_OFFSET);
