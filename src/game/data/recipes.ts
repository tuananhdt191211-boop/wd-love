import type { RecipeDef } from "./types";

/**
 * Món ăn. Thêm món mới: thêm một mục; không đổi `id` món đã có (DB lưu id).
 * Cấp món (1–10) tăng theo số mẻ đã nấu xong (dishMastery), mỗi cấp +10% giá bán và EXP.
 */
const LIST: RecipeDef[] = [
  { id: "banh_mi_op_la", name: "Bánh mì ốp la", unlockLevel: 1, cookSeconds: 15, servings: 10, baseSellCoins: 15, costCoins: 10, ingredientsReq: { banh_mi: 1, trung: 1 }, baseExp: 2, shape: "plate", color: "#f59e0b", accent: "#fde047" },
  { id: "tra_chanh_huong_duong", name: "Trà chanh & hướng dương", unlockLevel: 1, cookSeconds: 30, servings: 12, baseSellCoins: 12, costCoins: 8, ingredientsReq: { tra: 1, duong: 1 }, baseExp: 2, shape: "glass", color: "#facc15", accent: "#65a30d" },
  { id: "pho_bo", name: "Phở bò tái chín", unlockLevel: 2, cookSeconds: 120, servings: 15, baseSellCoins: 25, costCoins: 30, ingredientsReq: { bun_pho: 1, thit_bo: 1, rau_thom: 1, nuoc_mam: 1 }, baseExp: 3, shape: "bowl", color: "#fef3c7", accent: "#b91c1c" },
  { id: "bun_cha", name: "Bún chả Hà Nội", unlockLevel: 3, cookSeconds: 300, servings: 18, baseSellCoins: 35, costCoins: 45, ingredientsReq: { bun_pho: 1, thit_heo: 2, rau_thom: 1, nuoc_mam: 1 }, baseExp: 4, shape: "bowl", color: "#d97706", accent: "#78350f" },
  { id: "mi_y_sot_bo", name: "Mì Ý sốt bò bằm", unlockLevel: 3, cookSeconds: 420, servings: 18, baseSellCoins: 42, costCoins: 50, ingredientsReq: { bun_pho: 1, thit_bo: 1, ca_chua: 2, pho_mai: 1 }, baseExp: 5, shape: "plate", color: "#dc2626", accent: "#facc15" },
  { id: "com_tam", name: "Cơm tấm sườn bì chả", unlockLevel: 4, cookSeconds: 600, servings: 20, baseSellCoins: 48, costCoins: 70, ingredientsReq: { gao: 2, thit_heo: 2, trung: 1, nuoc_mam: 1 }, baseExp: 5, shape: "plate", color: "#fafaf9", accent: "#c2410c" },
  { id: "goi_cuon", name: "Gỏi cuốn tôm thịt", unlockLevel: 5, cookSeconds: 900, servings: 22, baseSellCoins: 60, costCoins: 90, ingredientsReq: { tom: 1, thit_heo: 1, bun_pho: 1, rau_thom: 2 }, baseExp: 6, shape: "roll", color: "#f5f5f4", accent: "#fb7185" },
  { id: "banh_xeo", name: "Bánh xèo miền Tây", unlockLevel: 6, cookSeconds: 1800, servings: 25, baseSellCoins: 85, costCoins: 140, ingredientsReq: { gao: 2, tom: 1, thit_heo: 1, rau_thom: 1 }, baseExp: 8, shape: "plate", color: "#facc15", accent: "#16a34a" },
  { id: "che_khuc_bach", name: "Chè khúc bạch", unlockLevel: 7, cookSeconds: 1200, servings: 20, baseSellCoins: 55, costCoins: 80, ingredientsReq: { sua: 2, duong: 2, dau_xanh: 1 }, baseExp: 6, shape: "glass", color: "#fff1f2", accent: "#f9a8d4" },
  { id: "bun_bo_hue", name: "Bún bò Huế", unlockLevel: 7, cookSeconds: 2700, servings: 28, baseSellCoins: 110, costCoins: 200, ingredientsReq: { bun_pho: 2, thit_bo: 2, ot: 2, nuoc_mam: 1 }, baseExp: 10, shape: "bowl", color: "#ea580c", accent: "#7f1d1d" },
  { id: "lau_hai_san", name: "Lẩu hải sản chua cay", unlockLevel: 8, cookSeconds: 3600, servings: 30, baseSellCoins: 160, costCoins: 320, ingredientsReq: { tom: 2, ca_hoi: 1, nam: 2, ot: 2, ca_chua: 2 }, baseExp: 14, shape: "pot", color: "#dc2626", accent: "#fb923c" },
  { id: "ca_hoi_sot_bo", name: "Cá hồi áp chảo sốt bơ", unlockLevel: 9, cookSeconds: 2400, servings: 26, baseSellCoins: 140, costCoins: 260, ingredientsReq: { ca_hoi: 2, bo: 1, rau_thom: 1, nam: 1 }, baseExp: 12, shape: "plate", color: "#fb923c", accent: "#fef08a" },
];

export const RECIPES: Record<string, RecipeDef> = Object.fromEntries(LIST.map((r) => [r.id, r]));
export const RECIPE_LIST: readonly RecipeDef[] = LIST;
export const recipeDef = (id: string): RecipeDef | undefined => RECIPES[id];

/** Số mẻ cần để lên từng cấp món (cấp 1 → 10) */
const MASTERY_STEPS = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45];
export const MAX_DISH_LEVEL = MASTERY_STEPS.length;

export function dishLevel(cooked: number) {
  let lv = 0;
  for (const s of MASTERY_STEPS) if (cooked >= s) lv++;
  return Math.max(1, lv);
}

/** Mẻ cần nấu thêm để lên cấp món tiếp theo (0 = tối đa) */
export function dishNextIn(cooked: number) {
  const next = MASTERY_STEPS.find((s) => s > cooked);
  return next === undefined ? 0 : next - cooked;
}

const mult = (cooked: number) => 1 + 0.1 * (dishLevel(cooked) - 1);
export const sellPrice = (r: RecipeDef, cooked: number) => Math.round(r.baseSellCoins * mult(cooked));
export const dishExp = (r: RecipeDef, cooked: number) => Math.round(r.baseExp * mult(cooked));
