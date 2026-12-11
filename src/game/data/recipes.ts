import type { CuisineRegion, DishShape, RecipeDef } from "./types";

export const CUISINE_LABEL: Record<CuisineRegion, string> = {
  viet: "Việt Nam",
  jp: "Nhật Bản",
  kr: "Hàn Quốc",
  cn: "Trung Hoa",
  thai: "Thái Lan",
  eu: "Châu Âu (Ý & Pháp)",
  us: "Mỹ & Hiện đại",
  drink: "Đồ uống",
  dessert: "Tráng miệng",
};

const mk = (
  id: string,
  name: string,
  cuisine: CuisineRegion,
  unlockLevel: number,
  cookSeconds: number,
  servings: number,
  baseSellCoins: number,
  costCoins: number,
  ingredientsReq: Record<string, number>,
  baseExp: number,
  shape: DishShape,
  color: string,
  accent: string,
): RecipeDef => ({
  id,
  name,
  cuisine,
  unlockLevel,
  cookSeconds,
  servings,
  baseSellCoins,
  costCoins,
  ingredientsReq,
  baseExp,
  shape,
  color,
  accent,
});

const LIST: RecipeDef[] = [
  /* ═══════════════ 1. ẨM THỰC VIỆT NAM (24 món) ═══════════════ */
  mk("banh_mi_op_la", "Bánh mì ốp la", "viet", 1, 15, 10, 15, 10, { banh_mi: 1, trung: 1 }, 2, "plate", "#f59e0b", "#fde047"),
  mk("xoi_xeo", "Xôi xéo hành phi", "viet", 1, 25, 12, 18, 12, { gao: 1, dau_xanh: 1, hanh_toi: 1 }, 2, "bowl", "#fde047", "#b45309"),
  mk("pho_bo", "Phở bò tái chín", "viet", 2, 120, 15, 25, 30, { bun_pho: 1, thit_bo: 1, rau_thom: 1, nuoc_mam: 1 }, 3, "bowl", "#fef3c7", "#b91c1c"),
  mk("pho_ga", "Phở gà ta lá chanh", "viet", 2, 150, 15, 28, 34, { bun_pho: 1, ga: 1, rau_thom: 1, chanh: 1 }, 3, "bowl", "#fef9c3", "#f59e0b"),
  mk("bun_cha", "Bún chả Hà Nội", "viet", 3, 300, 18, 35, 45, { bun_pho: 1, thit_heo: 2, rau_thom: 1, nuoc_mam: 1 }, 4, "bowl", "#d97706", "#78350f"),
  mk("banh_mi_thit_nuong", "Bánh mì thịt nướng", "viet", 3, 180, 16, 30, 36, { banh_mi: 1, thit_heo: 1, rau_thom: 1, ot: 1 }, 4, "plate", "#d97706", "#ef4444"),
  mk("com_tam", "Cơm tấm sườn bì chả", "viet", 4, 600, 20, 48, 70, { gao: 2, thit_heo: 2, trung: 1, nuoc_mam: 1 }, 5, "plate", "#fafaf9", "#c2410c"),
  mk("com_ga_hoi_an", "Cơm gà Hội An", "viet", 4, 540, 20, 50, 68, { gao: 2, ga: 2, rau_thom: 1, ot: 1 }, 5, "plate", "#fde047", "#d97706"),
  mk("banh_cuon_cha", "Bánh cuốn chả lụa", "viet", 4, 480, 18, 44, 60, { gao: 2, thit_heo: 1, nam: 1, nuoc_mam: 1 }, 5, "roll", "#fafaf9", "#d97706"),
  mk("goi_cuon", "Gỏi cuốn tôm thịt", "viet", 5, 900, 22, 60, 90, { tom: 1, thit_heo: 1, bun_pho: 1, rau_thom: 2 }, 6, "roll", "#f5f5f4", "#fb7185"),
  mk("bun_dau_mam_tom", "Bún đậu mắm tôm", "viet", 5, 660, 20, 54, 76, { bun_pho: 2, dau_hu: 2, thit_heo: 1, rau_thom: 1 }, 6, "plate", "#fef3c7", "#84cc16"),
  mk("mi_quang", "Mì Quảng tôm thịt", "viet", 5, 840, 22, 62, 92, { bun_pho: 2, tom: 1, ga: 1, dau_phong: 1 }, 7, "bowl", "#facc15", "#ea580c"),
  mk("banh_xeo", "Bánh xèo miền Tây", "viet", 6, 1800, 25, 85, 140, { gao: 2, tom: 1, thit_heo: 1, rau_thom: 1 }, 8, "plate", "#facc15", "#16a34a"),
  mk("banh_da_cua", "Bánh đa cua Hải Phòng", "viet", 6, 1500, 24, 92, 150, { bun_pho: 2, cua: 1, ca_chua: 1, rau_thom: 1 }, 9, "bowl", "#c2410c", "#ef4444"),
  mk("cao_lau", "Cao lầu Hội An", "viet", 6, 1200, 22, 74, 110, { mi_soi: 2, thit_heo: 2, rau_thom: 1, xi_dau: 1 }, 8, "bowl", "#b45309", "#16a34a"),
  mk("bun_bo_hue", "Bún bò Huế", "viet", 7, 2700, 28, 110, 200, { bun_pho: 2, thit_bo: 2, ot: 2, sa_rieng: 1 }, 10, "bowl", "#ea580c", "#7f1d1d"),
  mk("ca_ri_ga", "Cà ri gà bánh mì", "viet", 7, 2100, 26, 115, 195, { ga: 2, nuoc_dua: 2, banh_mi: 1, hanh_toi: 1 }, 11, "pot", "#eab308", "#b45309"),
  mk("cha_ca_la_vong", "Chả cá Lã Vọng", "viet", 7, 1950, 24, 108, 180, { ca_loc: 2, bun_pho: 2, rau_thom: 2, dau_phong: 1 }, 10, "pot", "#f59e0b", "#22c55e"),
  mk("lau_hai_san", "Lẩu hải sản chua cay", "viet", 8, 3600, 30, 160, 320, { tom: 2, ca_hoi: 1, nam: 2, ot: 2, ca_chua: 2 }, 14, "pot", "#dc2626", "#fb923c"),
  mk("muc_nuong_sa_te", "Mực nướng sa tế", "viet", 8, 2700, 26, 155, 280, { muc: 2, ot: 2, hanh_toi: 1, chanh: 1 }, 14, "plate", "#f97316", "#dc2626"),
  mk("hu_tieu_nam_vang", "Hủ tiếu Nam Vang", "viet", 8, 2200, 26, 130, 230, { bun_pho: 2, tom: 1, thit_heo: 2, trung: 1 }, 12, "bowl", "#fef3c7", "#fb923c"),
  mk("bo_kho_banh_mi", "Bò kho bánh mì", "viet", 9, 2500, 26, 145, 260, { thit_bo: 2, banh_mi: 2, sa_rieng: 1, ca_chua: 1 }, 13, "pot", "#b91c1c", "#f97316"),
  mk("ca_kho_to", "Cá kho tộ cơm niêu", "viet", 9, 2400, 26, 138, 240, { ca_loc: 2, gao: 2, nuoc_mam: 2, ot: 1 }, 13, "pot", "#78350f", "#f59e0b"),
  mk("cua_rang_me", "Cua biển rang me", "viet", 11, 3900, 30, 225, 430, { cua: 2, hanh_toi: 2, ot: 2, duong: 2 }, 20, "plate", "#ea580c", "#b91c1c"),

  /* ═══════════════ 2. ẨM THỰC NHẬT BẢN (12 món) ═══════════════ */
  mk("onigiri_ca_hoi", "Cơm nắm Onigiri", "jp", 2, 90, 14, 26, 28, { gao: 1, rong_bien: 1, ca_loc: 1 }, 3, "roll", "#fafaf9", "#14532d"),
  mk("takoyaki", "Bánh bạch tuộc Takoyaki", "jp", 3, 240, 16, 36, 46, { bot_mi: 1, trung: 1, xi_dau: 1, hanh_toi: 1 }, 4, "plate", "#d97706", "#78350f"),
  mk("ramen_tonkotsu", "Mì Ramen Tonkotsu", "jp", 4, 540, 20, 52, 72, { mi_soi: 2, thit_heo: 2, trung: 1, rong_bien: 1 }, 6, "bowl", "#fef3c7", "#dc2626"),
  mk("udon_tempura", "Mì Udon Tempura tôm", "jp", 5, 780, 22, 68, 98, { mi_soi: 2, tom: 1, bot_mi: 1, xi_dau: 1 }, 7, "bowl", "#fffbeb", "#f97316"),
  mk("gyudon_bo", "Cơm bò Gyudon", "jp", 5, 660, 20, 58, 80, { gao: 2, thit_bo: 2, trung: 1, xi_dau: 1 }, 6, "bowl", "#b45309", "#fde047"),
  mk("katsudon", "Cơm heo chiên xù Katsudon", "jp", 6, 1080, 22, 76, 115, { gao: 2, thit_heo: 2, bot_mi: 1, trung: 1 }, 8, "bowl", "#f59e0b", "#fef3c7"),
  mk("sushi_ca_hoi", "Sushi cá hồi tươi", "jp", 7, 1500, 24, 118, 205, { gao: 2, ca_hoi: 2, rong_bien: 1, xi_dau: 1 }, 11, "roll", "#fb923c", "#ffffff"),
  mk("sashimi_ca_ngu", "Sashimi cá ngừ đại dương", "jp", 9, 2400, 26, 168, 310, { ca_ngu: 2, xi_dau: 1, chanh: 1, rong_bien: 1 }, 15, "plate", "#e11d48", "#fecdd3"),
  mk("unagi_don", "Cơm lươn nướng Unagi", "jp", 9, 2200, 26, 152, 275, { gao: 2, ca_loc: 2, xi_dau: 2, duong: 1 }, 14, "bowl", "#7c2d12", "#facc15"),
  mk("sukiyaki_bo", "Lẩu bò Sukiyaki", "jp", 10, 3200, 28, 195, 370, { bo_wagyu: 1, dau_hu: 2, nam: 2, xi_dau: 2 }, 17, "pot", "#991b1b", "#fef3c7"),
  mk("wagyu_teppanyaki", "Bò Wagyu áp chảo Nhật", "jp", 12, 4200, 32, 265, 510, { bo_wagyu: 2, bo: 1, hanh_toi: 2, nam: 2 }, 24, "plate", "#7f1d1d", "#facc15"),
  mk("omakase_thuyen", "Thuyền Sushi Omakase", "jp", 14, 5400, 36, 340, 680, { ca_hoi: 2, ca_ngu: 2, tom_hum: 1, gao: 2 }, 30, "plate", "#f97316", "#facc15"),

  /* ═══════════════ 3. ẨM THỰC HÀN QUỐC (10 món) ═══════════════ */
  mk("kimbap_cuon", "Cơm cuộn Kimbap", "kr", 2, 100, 14, 24, 26, { gao: 1, rong_bien: 1, trung: 1, xuc_xich: 1 }, 3, "roll", "#14532d", "#fde047"),
  mk("tokbokki_cay", "Bánh gạo cay Tokbokki", "kr", 3, 220, 16, 34, 42, { banh_gao: 2, ot: 2, duong: 1, trung: 1 }, 4, "bowl", "#dc2626", "#fef3c7"),
  mk("mi_tuong_den", "Mì tương đen Jajangmyeon", "kr", 4, 480, 18, 46, 62, { mi_soi: 2, thit_heo: 1, xi_dau: 2, hanh_toi: 1 }, 5, "bowl", "#292524", "#fde68a"),
  mk("bibimbap", "Cơm trộn Bibimbap", "kr", 5, 720, 20, 58, 82, { gao: 2, thit_bo: 1, trung: 1, kim_chi: 1 }, 6, "bowl", "#f97316", "#22c55e"),
  mk("ga_ran_sot_cay", "Gà rán sốt cay Hàn Quốc", "kr", 5, 780, 22, 64, 92, { ga: 2, bot_mi: 1, ot: 2, mat_ong: 1 }, 7, "plate", "#dc2626", "#fbbf24"),
  mk("canh_kim_chi", "Canh kim chi đậu hũ", "kr", 6, 1020, 22, 72, 105, { kim_chi: 2, dau_hu: 2, thit_heo: 1, ot: 1 }, 8, "pot", "#ea580c", "#fef08a"),
  mk("tokbokki_pho_mai", "Tokbokki lắc phô mai kéo sợi", "kr", 7, 1500, 24, 112, 190, { banh_gao: 2, pho_mai: 2, ot: 1, xuc_xich: 1 }, 11, "pot", "#f97316", "#facc15"),
  mk("ba_chi_nuong_han", "Ba chỉ nướng Samgyeopsal", "kr", 8, 2100, 26, 136, 240, { thit_heo: 3, kim_chi: 2, rau_thom: 2, hanh_toi: 1 }, 13, "plate", "#b45309", "#ef4444"),
  mk("ga_ham_sam", "Gà hầm sâm Samgyetang", "kr", 10, 3000, 28, 182, 340, { ga: 3, gao: 2, hanh_toi: 2, nam: 2 }, 16, "pot", "#fef3c7", "#d97706"),
  mk("cua_ngam_tuong", "Cua ngâm tương Ganjang Gejang", "kr", 12, 4200, 32, 255, 490, { cua: 2, xi_dau: 2, ot: 2, gao: 2 }, 23, "plate", "#92400e", "#fb923c"),

  /* ═══════════════ 4. ẨM THỰC TRUNG HOA (10 món) ═══════════════ */
  mk("ha_cao_tom", "Há cảo tôm hấp", "cn", 3, 260, 16, 42, 54, { bot_mi: 1, tom: 1, hanh_toi: 1 }, 5, "roll", "#fafaf9", "#fb923c"),
  mk("com_chien_duong_chau", "Cơm chiên Dương Châu", "cn", 3, 240, 16, 36, 44, { gao: 2, trung: 1, xuc_xich: 1, hanh_toi: 1 }, 4, "plate", "#fde047", "#ef4444"),
  mk("mi_van_than", "Mì vằn thắn xá xíu", "cn", 4, 540, 20, 50, 68, { mi_soi: 2, thit_heo: 2, rau_thom: 1, xi_dau: 1 }, 5, "bowl", "#fef3c7", "#dc2626"),
  mk("dau_hu_tu_xuyen", "Đậu hũ sốt Tứ Xuyên", "cn", 5, 660, 20, 56, 78, { dau_hu: 2, thit_heo: 1, ot: 2, xi_dau: 1 }, 6, "bowl", "#dc2626", "#fefce8"),
  mk("ga_kung_pao", "Gà xào Kung Pao", "cn", 6, 1080, 22, 74, 110, { ga: 2, dau_phong: 2, ot: 2, xi_dau: 1 }, 8, "plate", "#b45309", "#dc2626"),
  mk("tieu_long_bao", "Tiểu long bao Thượng Hải", "cn", 7, 1500, 24, 98, 160, { bot_mi: 2, thit_heo: 2, hanh_toi: 1, xi_dau: 1 }, 10, "roll", "#fafaf9", "#d6d3d1"),
  mk("vit_quay_bac_kinh", "Vịt quay Bắc Kinh", "cn", 9, 2700, 28, 172, 315, { vit: 3, mat_ong: 2, xi_dau: 2, bot_mi: 1 }, 16, "plate", "#9a3412", "#f59e0b"),
  mk("lau_tu_xuyen", "Lẩu cay Tứ Xuyên uyên ương", "cn", 10, 3300, 30, 198, 375, { thit_bo: 3, nam: 2, ot: 3, dau_hu: 2 }, 18, "pot", "#b91c1c", "#fef3c7"),
  mk("dimsum_hoang_gia", "Xửng Dimsum Hoàng Gia", "cn", 11, 3600, 30, 220, 420, { tom: 2, cua: 1, bot_mi: 2, thit_heo: 2 }, 20, "roll", "#fef3c7", "#f97316"),
  mk("tom_hum_sot_xo", "Tôm hùm xào sốt XO", "cn", 13, 4800, 34, 310, 610, { tom_hum: 2, hanh_toi: 2, ot: 2, xi_dau: 2 }, 28, "plate", "#dc2626", "#facc15"),

  /* ═══════════════ 5. ẨM THỰC THÁI LAN (8 món) ═══════════════ */
  mk("som_tum", "Gỏi đu đủ Som Tum", "thai", 3, 210, 16, 32, 38, { ca_chua: 1, ot: 2, dau_phong: 1, chanh: 1 }, 4, "plate", "#84cc16", "#ef4444"),
  mk("pad_thai", "Pad Thái tôm đậu phộng", "thai", 5, 840, 22, 66, 96, { bun_pho: 2, tom: 1, trung: 1, dau_phong: 1 }, 7, "plate", "#f97316", "#a3e635"),
  mk("com_chien_dua", "Cơm chiên trái thơm Thái", "thai", 6, 1080, 22, 78, 118, { gao: 2, tom: 1, dau_tay: 1, hanh_toi: 1 }, 8, "plate", "#facc15", "#f97316"),
  mk("ca_ri_xanh_thai", "Cà ri xanh Thái Lan", "thai", 7, 1620, 24, 104, 172, { ga: 2, nuoc_dua: 2, sa_rieng: 2, ot: 1 }, 10, "pot", "#65a30d", "#fef9c3"),
  mk("tom_yum", "Canh chua cay Tom Yum", "thai", 8, 2200, 26, 142, 250, { tom: 2, nam: 2, sa_rieng: 2, chanh: 2 }, 13, "pot", "#ea580c", "#ef4444"),
  mk("xoi_xoai_thai", "Xôi xoài cốt dừa Thái", "thai", 6, 960, 22, 72, 105, { gao: 2, dau_tay: 2, nuoc_dua: 1, duong: 1 }, 8, "plate", "#facc15", "#ffffff"),
  mk("suon_cay_thai", "Tháp sườn cay khổng lồ", "thai", 9, 2500, 28, 164, 295, { thit_heo: 3, ot: 3, chanh: 2, rau_thom: 2 }, 15, "pot", "#16a34a", "#dc2626"),
  mk("cua_sot_ca_ri_thai", "Cua sốt cà ri trứng Thái", "thai", 11, 3900, 30, 232, 445, { cua: 2, trung: 2, nuoc_dua: 2, ot: 1 }, 21, "plate", "#eab308", "#ea580c"),

  /* ═══════════════ 6. ẨM THỰC CHÂU ÂU — Ý & PHÁP (14 món) ═══════════════ */
  mk("mi_y_sot_bo", "Mì Ý sốt bò bằm", "eu", 3, 420, 18, 42, 50, { mi_y: 1, thit_bo: 1, ca_chua: 2, pho_mai: 1 }, 5, "plate", "#dc2626", "#facc15"),
  mk("sup_bi_do_kem", "Súp nấm kem tươi Pháp", "eu", 4, 480, 18, 48, 64, { nam: 2, kem_tuoi: 1, hanh_toi: 1, banh_mi: 1 }, 5, "bowl", "#fef3c7", "#a8a29e"),
  mk("pizza_margherita", "Pizza Margherita cổ điển", "eu", 5, 780, 22, 68, 98, { bot_mi: 2, ca_chua: 2, pho_mai: 1, la_que: 1 }, 7, "plate", "#ef4444", "#fef08a"),
  mk("pasta_carbonara", "Mì Ý Carbonara kem trứng", "eu", 6, 1140, 22, 84, 128, { mi_y: 2, xuc_xich: 2, trung: 1, pho_mai: 1 }, 9, "plate", "#fef9c3", "#d97706"),
  mk("lasagna_bo", "Lasagna thịt bò đút lò", "eu", 7, 1800, 24, 116, 198, { mi_y: 2, thit_bo: 2, ca_chua: 2, pho_mai: 1 }, 11, "plate", "#c2410c", "#fde047"),
  mk("risotto_nam", "Cơm Ý Risotto nấm kem", "eu", 7, 1620, 24, 110, 185, { gao: 2, nam: 2, bo: 1, pho_mai: 1 }, 11, "bowl", "#fefce8", "#78716c"),
  mk("pizza_hai_san", "Pizza hải sản phô mai", "eu", 8, 2200, 26, 148, 265, { bot_mi: 2, tom: 1, muc: 1, pho_mai: 2 }, 14, "plate", "#fb923c", "#facc15"),
  mk("ca_hoi_sot_bo", "Cá hồi áp chảo sốt bơ", "eu", 9, 2400, 26, 140, 260, { ca_hoi: 2, bo: 1, rau_thom: 1, nam: 1 }, 12, "plate", "#fb923c", "#fef08a"),
  mk("bo_bit_tet", "Bò bít tết sốt bơ tỏi", "eu", 10, 3000, 28, 185, 360, { thit_bo: 3, bo: 1, nam: 2, hanh_toi: 1 }, 16, "plate", "#7f1d1d", "#fde047"),
  mk("bo_ham_ruou_vang", "Bò hầm rượu vang Pháp", "eu", 10, 3300, 28, 205, 390, { thit_bo: 3, ruou_vang: 1, nam: 2, khoai_tay: 2 }, 18, "pot", "#7f1d1d", "#ef4444"),
  mk("tom_hum_pho_mai", "Tôm nướng phô mai đút lò", "eu", 11, 4200, 32, 230, 450, { tom: 3, pho_mai: 2, bo: 1, rau_thom: 1 }, 20, "pot", "#ea580c", "#fef08a"),
  mk("uc_vit_sot_cam", "Ức vịt áp chảo sốt vang", "eu", 12, 4200, 32, 258, 495, { vit: 3, ruou_vang: 1, bo: 1, mat_ong: 1 }, 23, "plate", "#9a3412", "#fbbf24"),
  mk("risotto_truffle", "Risotto nấm Truffle đen", "eu", 13, 4800, 34, 305, 600, { gao: 2, nam_truffle: 2, bo: 1, pho_mai: 2 }, 27, "bowl", "#292524", "#fef08a"),
  mk("beef_wellington", "Bò Wellington Hoàng Gia", "eu", 15, 6000, 38, 390, 780, { bo_wagyu: 2, nam_truffle: 1, bot_mi: 2, bo: 2 }, 35, "plate", "#b45309", "#991b1b"),

  /* ═══════════════ 7. ẨM THỰC MỸ & HIỆN ĐẠI (8 món) ═══════════════ */
  mk("khoai_tay_chien", "Khoai tây chiên giòn", "us", 1, 20, 12, 14, 9, { khoai_tay: 2, ca_chua: 1 }, 2, "plate", "#facc15", "#ef4444"),
  mk("hotdog_my", "Hotdog xúc xích Mỹ", "us", 2, 75, 14, 24, 24, { banh_mi: 1, xuc_xich: 1, ca_chua: 1 }, 3, "plate", "#d97706", "#dc2626"),
  mk("burger_bo_pho_mai", "Burger bò phô mai tan chảy", "us", 4, 480, 18, 52, 70, { banh_mi: 1, thit_bo: 1, pho_mai: 1, ca_chua: 1 }, 6, "plate", "#b45309", "#facc15"),
  mk("salad_ca_hoi_bo", "Salad cá hồi quả bơ", "us", 6, 1140, 22, 88, 138, { ca_hoi: 1, bo_trai: 2, rau_thom: 2, chanh: 1 }, 9, "bowl", "#22c55e", "#fb923c"),
  mk("fish_and_chips", "Cá tẩm bột Fish & Chips", "us", 5, 720, 20, 56, 78, { ca_loc: 2, khoai_tay: 2, bot_mi: 1, chanh: 1 }, 6, "plate", "#f59e0b", "#fef08a"),
  mk("suon_nuong_bbq", "Sườn nướng sốt BBQ Mỹ", "us", 8, 2400, 26, 146, 260, { thit_heo: 3, mat_ong: 2, ca_chua: 2, hanh_toi: 1 }, 14, "plate", "#7c2d12", "#dc2626"),
  mk("mac_and_cheese", "Nui đút lò Mac & Cheese", "us", 7, 1440, 24, 102, 168, { mi_y: 2, pho_mai: 2, sua: 1, bo: 1 }, 10, "bowl", "#facc15", "#ea580c"),
  mk("tom_hum_bo_toi", "Tôm hùm nướng bơ tỏi", "us", 14, 5400, 36, 345, 690, { tom_hum: 2, bo: 2, hanh_toi: 2, chanh: 1 }, 31, "plate", "#dc2626", "#fef08a"),

  /* ═══════════════ 8. ĐỒ UỐNG (10 món) ═══════════════ */
  mk("tra_chanh_huong_duong", "Trà chanh & hướng dương", "drink", 1, 30, 12, 12, 8, { tra: 1, duong: 1, chanh: 1 }, 2, "glass", "#facc15", "#65a30d"),
  mk("ca_phe_sua_da", "Cà phê sữa đá", "drink", 1, 20, 12, 16, 10, { ca_phe: 1, sua: 1, duong: 1 }, 2, "glass", "#78350f", "#fef3c7"),
  mk("ca_phe_trung", "Cà phê trứng Hà Nội", "drink", 2, 90, 14, 26, 26, { ca_phe: 1, trung: 1, sua: 1 }, 3, "glass", "#78350f", "#fef08a"),
  mk("tra_dao_cam_sa", "Trà đào cam sả", "drink", 3, 180, 16, 32, 38, { tra: 1, sa_rieng: 1, dau_tay: 1, duong: 1 }, 4, "glass", "#fb923c", "#22c55e"),
  mk("sinh_to_bo_sap", "Sinh tố bơ sáp cốt dừa", "drink", 4, 360, 18, 44, 58, { bo_trai: 2, sua: 1, nuoc_dua: 1, duong: 1 }, 5, "glass", "#84cc16", "#fef9c3"),
  mk("matcha_latte", "Matcha Latte Nhật Bản", "drink", 5, 600, 20, 56, 78, { matcha: 2, sua: 2, duong: 1 }, 6, "glass", "#4d7c0f", "#ffffff"),
  mk("tra_sua_tran_chau", "Trà sữa trân châu đường đen", "drink", 6, 1080, 24, 68, 100, { tra: 2, sua: 2, duong: 2 }, 7, "glass", "#d6a574", "#292524"),
  mk("cappuccino_y", "Cappuccino kem sữa Ý", "drink", 7, 1200, 24, 86, 135, { ca_phe: 2, sua: 2, kem_tuoi: 1 }, 9, "glass", "#92400e", "#fffbeb"),
  mk("chocolate_nong", "Sô-cô-la nóng kem tươi", "drink", 8, 1500, 24, 118, 205, { socola: 1, sua: 2, kem_tuoi: 2 }, 11, "glass", "#451a03", "#fff1f2"),
  mk("cocktail_dau_tay", "Mocktail dâu tây mật ong", "drink", 9, 1800, 26, 126, 220, { dau_tay: 2, mat_ong: 2, chanh: 1, ruou_vang: 1 }, 12, "glass", "#f43f5e", "#fde047"),

  /* ═══════════════ 9. TRÁNG MIỆNG & BÁNH NGỌT (12 món) ═══════════════ */
  mk("banh_flan", "Bánh Flan caramel", "dessert", 2, 120, 14, 24, 24, { trung: 1, sua: 1, duong: 1 }, 3, "plate", "#fde047", "#92400e"),
  mk("che_dau_xanh", "Chè đậu xanh nước dừa", "dessert", 3, 240, 16, 32, 38, { dau_xanh: 2, nuoc_dua: 1, duong: 1 }, 4, "bowl", "#bef264", "#ffffff"),
  mk("che_thai", "Chè Thái sầu riêng cốt dừa", "dessert", 4, 480, 18, 46, 62, { nuoc_dua: 2, sua: 1, duong: 2 }, 5, "glass", "#fef9c3", "#22c55e"),
  mk("banh_croissant", "Bánh sừng bò Croissant Pháp", "dessert", 5, 720, 20, 66, 94, { bot_mi: 2, bo: 1, trung: 1, sua: 1 }, 7, "plate", "#f59e0b", "#fef3c7"),
  mk("pancake_mat_ong", "Bánh Pancake mật ong dâu", "dessert", 5, 600, 20, 56, 78, { bot_mi: 2, trung: 1, mat_ong: 1, dau_tay: 1 }, 6, "plate", "#fbbf24", "#fb7185"),
  mk("che_khuc_bach", "Chè khúc bạch hạnh nhân", "dessert", 7, 1200, 20, 55, 80, { sua: 2, duong: 2, dau_xanh: 1 }, 6, "glass", "#fff1f2", "#f9a8d4"),
  mk("mochi_matcha", "Bánh Mochi kem Matcha", "dessert", 6, 960, 22, 74, 108, { gao: 2, matcha: 2, kem_tuoi: 1, duong: 1 }, 8, "roll", "#84cc16", "#ffffff"),
  mk("panna_cotta", "Panna Cotta dâu tây Ý", "dessert", 7, 1320, 24, 92, 145, { kem_tuoi: 2, sua: 1, dau_tay: 2, duong: 1 }, 9, "glass", "#fff1f2", "#e11d48"),
  mk("bingsu_xoai", "Bingsu xoài tuyết Hàn Quốc", "dessert", 8, 1620, 24, 114, 190, { sua: 2, kem_tuoi: 2, dau_tay: 2, mat_ong: 1 }, 11, "bowl", "#fde047", "#ffffff"),
  mk("tiramisu_ca_phe", "Bánh Tiramisu cà phê Ý", "dessert", 9, 1800, 24, 135, 240, { bot_mi: 2, trung: 1, ca_phe: 1, socola: 1 }, 13, "plate", "#78350f", "#fef3c7"),
  mk("cheesecake_dau", "Bánh Cheesecake phô mai dâu", "dessert", 10, 2400, 26, 166, 305, { pho_mai: 2, kem_tuoi: 2, dau_tay: 2, bot_mi: 1 }, 15, "plate", "#fef9c3", "#f43f5e"),
  mk("banh_lava_socola", "Bánh Lava Sô-cô-la tan chảy", "dessert", 11, 3000, 28, 210, 400, { socola: 2, bo: 1, trung: 2, bot_mi: 2 }, 19, "plate", "#451a03", "#fb7185"),
];

export const RECIPES: Record<string, RecipeDef> = Object.fromEntries(LIST.map((r) => [r.id, r]));
export const RECIPE_LIST: readonly RecipeDef[] = LIST;
export const recipeDef = (id: string): RecipeDef | undefined => RECIPES[id];

export function recipeCategory(r: RecipeDef): CuisineRegion {
  return r.cuisine ?? "viet";
}

const MASTERY_STEPS = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45];
export const MAX_DISH_LEVEL = MASTERY_STEPS.length;

export function dishLevel(cooked: number) {
  let lv = 0;
  for (const s of MASTERY_STEPS) if (cooked >= s) lv++;
  return Math.max(1, lv);
}

export function dishNextIn(cooked: number) {
  const next = MASTERY_STEPS.find((s) => s > cooked);
  return next === undefined ? 0 : next - cooked;
}

const mult = (cooked: number) => 1 + 0.1 * (dishLevel(cooked) - 1);
export const sellPrice = (r: RecipeDef, cooked: number) => Math.round(r.baseSellCoins * mult(cooked));
export const dishExp = (r: RecipeDef, cooked: number) => Math.round(r.baseExp * mult(cooked));
