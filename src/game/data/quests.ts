/**
 * Hướng dẫn tân thủ (7 bước), nhiệm vụ hằng ngày (5 việc + Rương Kim Cương) và 12 thành tựu.
 * Tiến độ do server ghi (src/game/server/quests.ts); file này chỉ là cấu hình, dùng chung client và server.
 * Không đổi `id` đã có: DB lưu các id này.
 */

export interface TutorialStep {
  title: string;
  hint: string;
  /** Quà nhỏ khi nhận */
  coins: number;
}

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  { title: "Đặt một món đồ", hint: "Mở Trang trí, mua 1 ghế hoặc đồ trang trí rồi bấm Lưu quán.", coins: 60 },
  { title: "Nấu món đầu tiên", hint: "Bấm vào bếp có dấu +, chọn một món và bấm Nấu.", coins: 60 },
  { title: "Thu hoạch món lên quầy", hint: "Món chín thì bấm Bưng ra quầy (hoặc đợi đầu bếp tự bưng).", coins: 60 },
  { title: "Phục vụ 3 khách", hint: "Khách vào gọi món, phục vụ bưng ra bàn. Bán đủ 3 suất.", coins: 80 },
  { title: "Cho nhân viên hồi sức", hint: "Bấm vào một nhân viên: cho uống nước, ăn món trên quầy hoặc cho nghỉ.", coins: 80 },
  { title: "Mở quà hoặc đố vui", hint: "Bấm hộp quà hoặc cuộn đố vui trên thanh trên cùng.", coins: 80 },
  { title: "Ghé quán hàng xóm", hint: "Mở Hàng xóm, ghé một quán và giúp một việc.", coins: 120 },
];
export const TUTORIAL_DONE = TUTORIAL_STEPS.length;

export type QuestKind = "cook" | "serve" | "earn" | "clean" | "help";

export interface DailyQuestDef {
  id: QuestKind;
  title: string;
  goal: number;
  coins: number;
  exp: number;
  gems: number;
}

export const DAILY_QUESTS: readonly DailyQuestDef[] = [
  { id: "cook", title: "Nấu 3 mẻ món", goal: 3, coins: 60, exp: 15, gems: 2 },
  { id: "serve", title: "Phục vụ 15 khách", goal: 15, coins: 80, exp: 20, gems: 3 },
  { id: "earn", title: "Thu 500 vàng từ bán món", goal: 500, coins: 70, exp: 20, gems: 2 },
  { id: "clean", title: "Dọn 10 đĩa bẩn", goal: 10, coins: 50, exp: 15, gems: 2 },
  { id: "help", title: "Phụ quán 2 bạn bè", goal: 2, coins: 60, exp: 25, gems: 3 },
];
export const QUEST_KINDS = DAILY_QUESTS.map((q) => q.id);

/** Xong cả 5 nhiệm vụ ngày */
export const DIAMOND_CHEST = { id: "chest", title: "Rương Kim Cương", coins: 250, rare: 2, gems: 15 } as const;

export type AchievementMetric = "popularity" | "served" | "dishMax" | "friends" | "pantryKinds" | "level" | "batches" | "vip" | "pests" | "decor";

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  metric: AchievementMetric;
  goal: number;
  /** Đồ trang trí độc quyền (furniture.ts, exclusive) */
  item?: string;
  coins?: number;
  gems?: number;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  { id: "serve_100", title: "Quán quen", description: "Phục vụ 100 khách", metric: "served", goal: 100, coins: 300 },
  { id: "serve_500", title: "Phố ai cũng biết", description: "Phục vụ 500 khách", metric: "served", goal: 500, item: "fountain_crystal" },
  { id: "pop_100", title: "Năm sao tròn", description: "Đạt 100 độ nổi tiếng (5.0 sao)", metric: "popularity", goal: 100, item: "stage_idol_vip" },
  { id: "dish_lv10_5", title: "Bếp trưởng vàng", description: "Nâng 5 món lên Lv.10", metric: "dishMax", goal: 5, item: "trophy_golden_chef" },
  { id: "friends_15", title: "Hàng xóm thân thiết", description: "Có 15 bạn bè", metric: "friends", goal: 15, item: "peach_blossom_lucky" },
  { id: "pantry_20", title: "Kho đủ vị", description: "Có đủ cả 20 loại nguyên liệu trong kho", metric: "pantryKinds", goal: 20, coins: 500 },
  { id: "level_5", title: "Quán vững vàng", description: "Đạt cấp 5", metric: "level", goal: 5, coins: 300 },
  { id: "level_10", title: "Quán lâu năm", description: "Đạt cấp 10", metric: "level", goal: 10, coins: 800 },
  { id: "batch_100", title: "Lửa không tắt", description: "Nấu xong 100 mẻ", metric: "batches", goal: 100, coins: 500 },
  { id: "vip_20", title: "Được giới sành ăn khen", description: "Phục vụ 20 khách VIP", metric: "vip", goal: 20, coins: 600 },
  { id: "pest_30", title: "Bắt chuột thần tốc", description: "Đuổi 30 con chuột", metric: "pests", goal: 30, coins: 300 },
  { id: "decor_60", title: "Quán xinh nhất phố", description: "Đạt 60 điểm trang trí", metric: "decor", goal: 60, coins: 400 },
  { id: "serve_1000", title: "Quán trứ danh", description: "Phục vụ 1.000 khách", metric: "served", goal: 1000, item: "statue_lucky_cat" },
  { id: "serve_2500", title: "Huyền thoại phố ẩm thực", description: "Phục vụ 2.500 khách", metric: "served", goal: 2500, coins: 2500 },
  { id: "dish_lv10_10", title: "Đại sư ẩm thực", description: "Nâng 10 món lên Lv.10", metric: "dishMax", goal: 10, coins: 1500 },
  { id: "batch_250", title: "Bếp đỏ quanh năm", description: "Nấu xong 250 mẻ", metric: "batches", goal: 250, coins: 1000 },
  { id: "vip_50", title: "Điểm hẹn thực khách VIP", description: "Phục vụ 50 khách VIP", metric: "vip", goal: 50, coins: 1200 },
  { id: "pest_80", title: "Khắc tinh của chuột", description: "Đuổi 80 con chuột", metric: "pests", goal: 80, coins: 600 },
  { id: "decor_120", title: "Kỳ quan phố cổ", description: "Đạt 120 điểm trang trí", metric: "decor", goal: 120, coins: 900 },
  { id: "level_12", title: "Ông trùm ẩm thực", description: "Đạt cấp 12", metric: "level", goal: 12, coins: 2000 },
  { id: "gem_lv5", title: "Chủ quán khởi sắc", description: "Đạt cấp độ 5", metric: "level", goal: 5, coins: 300, gems: 12 },
  { id: "gem_lv10", title: "Thương hiệu nổi tiếng", description: "Đạt cấp độ 10", metric: "level", goal: 10, coins: 800, gems: 25 },
  { id: "gem_decor_80", title: "Không gian check-in", description: "Đạt 80 Điểm Đẹp cho quán", metric: "decor", goal: 80, coins: 400, gems: 15 },
  { id: "gem_decor_250", title: "Kiến trúc sư ẩm thực", description: "Đạt 250 Điểm Đẹp cho quán", metric: "decor", goal: 250, coins: 1200, gems: 35 },
  { id: "gem_batches_30", title: "Bếp đỏ lửa quanh năm", description: "Nấu thành công 30 mẻ món", metric: "batches", goal: 30, coins: 350, gems: 12 },
  { id: "gem_vip_15", title: "Chiều lòng thượng đế", description: "Phục vụ 15 khách VIP", metric: "vip", goal: 15, coins: 600, gems: 20 },

];
export const ACHIEVEMENT_BY_ID: Record<string, AchievementDef> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
