import type { IngredientDef } from "./types";

/** 20 nguyên liệu. common mua được ở chợ bằng vàng; rare chỉ có từ hộp quà, đố vui hoặc đổi với người chơi khác. */
const LIST: IngredientDef[] = [
  { id: "trung", name: "Trứng", rarity: "common", price: 6, color: "#fde68a" },
  { id: "thit_bo", name: "Thịt bò", rarity: "common", price: 18, color: "#b91c1c" },
  { id: "thit_heo", name: "Thịt heo", rarity: "common", price: 14, color: "#fda4af" },
  { id: "ga", name: "Gà", rarity: "common", price: 14, color: "#fdba74" },
  { id: "ca_hoi", name: "Cá hồi", rarity: "rare", price: 0, color: "#fb923c" },
  { id: "tom", name: "Tôm", rarity: "rare", price: 0, color: "#f97316" },
  { id: "gao", name: "Gạo", rarity: "common", price: 5, color: "#f5f5f4" },
  { id: "bun_pho", name: "Bún / Phở", rarity: "common", price: 6, color: "#fafaf9" },
  { id: "banh_mi", name: "Bánh mì", rarity: "common", price: 5, color: "#d97706" },
  { id: "ca_chua", name: "Cà chua", rarity: "common", price: 4, color: "#ef4444" },
  { id: "rau_thom", name: "Rau thơm", rarity: "common", price: 3, color: "#22c55e" },
  { id: "nam", name: "Nấm", rarity: "common", price: 8, color: "#a8a29e" },
  { id: "pho_mai", name: "Phô mai", rarity: "rare", price: 0, color: "#facc15" },
  { id: "sua", name: "Sữa", rarity: "common", price: 7, color: "#f8fafc" },
  { id: "duong", name: "Đường", rarity: "common", price: 3, color: "#e7e5e4" },
  { id: "bo", name: "Bơ", rarity: "rare", price: 0, color: "#fef08a" },
  { id: "ot", name: "Ớt", rarity: "common", price: 2, color: "#dc2626" },
  { id: "nuoc_mam", name: "Nước mắm", rarity: "common", price: 4, color: "#92400e" },
  { id: "tra", name: "Trà", rarity: "common", price: 4, color: "#65a30d" },
  { id: "dau_xanh", name: "Đậu xanh", rarity: "common", price: 5, color: "#84cc16" },
];

export const INGREDIENTS: Record<string, IngredientDef> = Object.fromEntries(LIST.map((i) => [i.id, i]));
export const INGREDIENT_LIST: readonly IngredientDef[] = LIST;
export const RARE_INGREDIENTS = LIST.filter((i) => i.rarity === "rare").map((i) => i.id);
export const COMMON_INGREDIENTS = LIST.filter((i) => i.rarity === "common").map((i) => i.id);

/** Gói nguyên liệu cơ bản cho quán mới (10 loại) */
export const STARTER_INGREDIENTS: Record<string, number> = {
  trung: 10,
  banh_mi: 10,
  tra: 10,
  duong: 10,
  gao: 6,
  bun_pho: 6,
  thit_bo: 4,
  rau_thom: 10,
  nuoc_mam: 6,
  ot: 6,
};
