import type { IngredientDef } from "./types";

/**
 * 52 nguyên liệu Á–Âu chia nhóm logic: thịt, hải sản, tinh bột, rau củ, gia vị, sữa/pha chế và nguyên liệu hiếm.
 * common: mua trực tiếp ở Chợ bằng vàng; rare: từ Hộp quà, Đố vui, Sạp ngày, hoặc Chợ đổi giữa người chơi.
 */
export const INGREDIENT_GROUPS = {
  meat: "Thịt & Hải sản",
  starch: "Gạo, Mì & Bột",
  produce: "Rau củ & Trái cây",
  dairy: "Sữa & Pha chế",
  rare: "Nguyên liệu Hiếm",
} as const;

const LIST: IngredientDef[] = [
  // Thịt & Hải sản thường
  { id: "trung", name: "Trứng", rarity: "common", price: 6, color: "#fde68a", group: "meat" },
  { id: "thit_bo", name: "Thịt bò", rarity: "common", price: 18, color: "#b91c1c", group: "meat" },
  { id: "thit_heo", name: "Thịt heo", rarity: "common", price: 14, color: "#fda4af", group: "meat" },
  { id: "ga", name: "Thịt gà", rarity: "common", price: 14, color: "#fdba74", group: "meat" },
  { id: "vit", name: "Thịt vịt", rarity: "common", price: 17, color: "#c2410c", group: "meat" },
  { id: "ca_loc", name: "Cá tươi", rarity: "common", price: 15, color: "#93c5fd", group: "meat" },
  { id: "xuc_xich", name: "Xúc xích & Thịt nguội", rarity: "common", price: 16, color: "#dc2626", group: "meat" },
  { id: "dau_hu", name: "Đậu hũ", rarity: "common", price: 6, color: "#fefce8", group: "meat" },

  // Gạo, Mì & Bột
  { id: "gao", name: "Gạo", rarity: "common", price: 5, color: "#f5f5f4", group: "starch" },
  { id: "bun_pho", name: "Bún / Phở", rarity: "common", price: 6, color: "#fafaf9", group: "starch" },
  { id: "banh_mi", name: "Bánh mì", rarity: "common", price: 5, color: "#d97706", group: "starch" },
  { id: "bot_mi", name: "Bột mì", rarity: "common", price: 5, color: "#fef3c7", group: "starch" },
  { id: "mi_soi", name: "Mì trứng / Ramen", rarity: "common", price: 7, color: "#fde047", group: "starch" },
  { id: "mi_y", name: "Mì Pasta Ý", rarity: "common", price: 8, color: "#facc15", group: "starch" },
  { id: "banh_gao", name: "Bánh gạo Hàn", rarity: "common", price: 8, color: "#fffbeb", group: "starch" },
  { id: "rong_bien", name: "Rong biển", rarity: "common", price: 7, color: "#14532d", group: "starch" },

  // Rau củ & Gia vị
  { id: "ca_chua", name: "Cà chua", rarity: "common", price: 4, color: "#ef4444", group: "produce" },
  { id: "rau_thom", name: "Rau thơm", rarity: "common", price: 3, color: "#22c55e", group: "produce" },
  { id: "nam", name: "Nấm", rarity: "common", price: 8, color: "#a8a29e", group: "produce" },
  { id: "ot", name: "Ớt", rarity: "common", price: 2, color: "#dc2626", group: "produce" },
  { id: "nuoc_mam", name: "Nước mắm", rarity: "common", price: 4, color: "#92400e", group: "produce" },
  { id: "dau_xanh", name: "Đậu xanh", rarity: "common", price: 5, color: "#84cc16", group: "produce" },
  { id: "chanh", name: "Chanh tươi", rarity: "common", price: 3, color: "#a3e635", group: "produce" },
  { id: "hanh_toi", name: "Hành tỏi", rarity: "common", price: 3, color: "#f5d0fe", group: "produce" },
  { id: "khoai_tay", name: "Khoai tây", rarity: "common", price: 5, color: "#d6b26b", group: "produce" },
  { id: "kim_chi", name: "Kim chi", rarity: "common", price: 8, color: "#ea580c", group: "produce" },
  { id: "xi_dau", name: "Xì dầu & Miso", rarity: "common", price: 6, color: "#451a03", group: "produce" },
  { id: "sa_rieng", name: "Sả & Riềng", rarity: "common", price: 4, color: "#bef264", group: "produce" },
  { id: "dau_phong", name: "Đậu phộng & Mè", rarity: "common", price: 5, color: "#d97706", group: "produce" },
  { id: "la_que", name: "Húng quế & Thảo mộc", rarity: "common", price: 6, color: "#15803d", group: "produce" },
  { id: "dau_tay", name: "Dâu tây & Xoài", rarity: "common", price: 9, color: "#fb7185", group: "produce" },
  { id: "bo_trai", name: "Quả bơ sáp", rarity: "common", price: 10, color: "#65a30d", group: "produce" },

  // Sữa & Pha chế
  { id: "sua", name: "Sữa tươi", rarity: "common", price: 7, color: "#f8fafc", group: "dairy" },
  { id: "duong", name: "Đường", rarity: "common", price: 3, color: "#e7e5e4", group: "dairy" },
  { id: "tra", name: "Trà xanh", rarity: "common", price: 4, color: "#65a30d", group: "dairy" },
  { id: "ca_phe", name: "Cà phê rang", rarity: "common", price: 7, color: "#5c2e14", group: "dairy" },
  { id: "nuoc_dua", name: "Nước cốt dừa", rarity: "common", price: 8, color: "#f8fafc", group: "dairy" },
  { id: "kem_tuoi", name: "Kem tươi", rarity: "common", price: 10, color: "#fff1f2", group: "dairy" },
  { id: "mat_ong", name: "Mật ong", rarity: "common", price: 9, color: "#f59e0b", group: "dairy" },
  { id: "matcha", name: "Bột Matcha Nhật", rarity: "common", price: 11, color: "#4d7c0f", group: "dairy" },

  // Nguyên liệu Hiếm (12 loại: thưởng quà, đố vui, sạp ngày, chợ đổi)
  { id: "ca_hoi", name: "Cá hồi Na Uy", rarity: "rare", price: 0, color: "#fb923c", group: "rare" },
  { id: "tom", name: "Tôm sú", rarity: "rare", price: 0, color: "#f97316", group: "rare" },
  { id: "pho_mai", name: "Phô mai Ý", rarity: "rare", price: 0, color: "#facc15", group: "rare" },
  { id: "bo", name: "Bơ Pháp", rarity: "rare", price: 0, color: "#fef08a", group: "rare" },
  { id: "muc", name: "Mực tươi", rarity: "rare", price: 0, color: "#fbcfe8", group: "rare" },
  { id: "cua", name: "Cua biển", rarity: "rare", price: 0, color: "#ea580c", group: "rare" },
  { id: "socola", name: "Sô-cô-la Bỉ", rarity: "rare", price: 0, color: "#451a03", group: "rare" },
  { id: "bo_wagyu", name: "Bò Wagyu", rarity: "rare", price: 0, color: "#991b1b", group: "rare" },
  { id: "nam_truffle", name: "Nấm Truffle", rarity: "rare", price: 0, color: "#292524", group: "rare" },
  { id: "tom_hum", name: "Tôm hùm", rarity: "rare", price: 0, color: "#dc2626", group: "rare" },
  { id: "ca_ngu", name: "Cá ngừ đại dương", rarity: "rare", price: 0, color: "#e11d48", group: "rare" },
  { id: "ruou_vang", name: "Rượu vang nấu sốt", rarity: "rare", price: 0, color: "#7f1d1d", group: "rare" },
];

export const INGREDIENTS: Record<string, IngredientDef> = Object.fromEntries(LIST.map((i) => [i.id, i]));
export const INGREDIENT_LIST: readonly IngredientDef[] = LIST;
export const RARE_INGREDIENTS = LIST.filter((i) => i.rarity === "rare").map((i) => i.id);
export const COMMON_INGREDIENTS = LIST.filter((i) => i.rarity === "common").map((i) => i.id);

export const STARTER_INGREDIENTS: Record<string, number> = {
  trung: 12,
  banh_mi: 10,
  tra: 10,
  duong: 10,
  gao: 8,
  bun_pho: 8,
  thit_bo: 5,
  thit_heo: 5,
  ga: 5,
  rau_thom: 10,
  nuoc_mam: 8,
  ot: 6,
  ca_phe: 8,
  sua: 8,
  chanh: 6,
  hanh_toi: 8,
  dau_xanh: 6,
};
