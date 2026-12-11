import type { RecipeDef } from "./types";

/** Món ăn. Thêm món mới: thêm một mục; không đổi `id` món đã có (DB lưu id). */
const LIST: RecipeDef[] = [
  { id: "banh_mi_op_la", name: "Bánh mì ốp la", unlockLevel: 1, cookSeconds: 15, servings: 10, sellCoins: 15, costCoins: 30, expReward: 2, shape: "plate", color: "#f59e0b", accent: "#fde047" },
  { id: "tra_chanh_huong_duong", name: "Trà chanh & hướng dương", unlockLevel: 1, cookSeconds: 30, servings: 12, sellCoins: 12, costCoins: 35, expReward: 2, shape: "glass", color: "#facc15", accent: "#65a30d" },
  { id: "pho_bo", name: "Phở bò tái chín", unlockLevel: 2, cookSeconds: 120, servings: 15, sellCoins: 25, costCoins: 90, expReward: 3, shape: "bowl", color: "#fef3c7", accent: "#b91c1c" },
  { id: "bun_cha", name: "Bún chả Hà Nội", unlockLevel: 3, cookSeconds: 300, servings: 18, sellCoins: 35, costCoins: 160, expReward: 4, shape: "bowl", color: "#d97706", accent: "#78350f" },
  { id: "com_tam", name: "Cơm tấm sườn bì chả", unlockLevel: 4, cookSeconds: 600, servings: 20, sellCoins: 48, costCoins: 260, expReward: 5, shape: "plate", color: "#fafaf9", accent: "#c2410c" },
  { id: "goi_cuon", name: "Gỏi cuốn tôm thịt", unlockLevel: 5, cookSeconds: 900, servings: 22, sellCoins: 60, costCoins: 380, expReward: 6, shape: "roll", color: "#f5f5f4", accent: "#fb7185" },
  { id: "banh_xeo", name: "Bánh xèo miền Tây", unlockLevel: 6, cookSeconds: 1800, servings: 25, sellCoins: 85, costCoins: 600, expReward: 8, shape: "plate", color: "#facc15", accent: "#16a34a" },
  { id: "bun_bo_hue", name: "Bún bò Huế", unlockLevel: 7, cookSeconds: 2700, servings: 28, sellCoins: 110, costCoins: 900, expReward: 10, shape: "bowl", color: "#ea580c", accent: "#7f1d1d" },
  { id: "che_khuc_bach", name: "Chè khúc bạch", unlockLevel: 7, cookSeconds: 1200, servings: 20, sellCoins: 55, costCoins: 340, expReward: 6, shape: "glass", color: "#fff1f2", accent: "#f9a8d4" },
  { id: "lau_hai_san", name: "Lẩu hải sản chua cay", unlockLevel: 8, cookSeconds: 3600, servings: 30, sellCoins: 160, costCoins: 1400, expReward: 14, shape: "pot", color: "#dc2626", accent: "#fb923c" },
];

export const RECIPES: Record<string, RecipeDef> = Object.fromEntries(LIST.map((r) => [r.id, r]));

export const RECIPE_LIST: readonly RecipeDef[] = LIST;

export const recipeDef = (id: string): RecipeDef | undefined => RECIPES[id];
