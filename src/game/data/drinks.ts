/**
 * Đồ uống hồi năng lượng cho nhân viên, mua thẳng bằng vàng ở popover "Cho ăn / Uống".
 * Thêm loại mới: thêm một mục; không đổi `id` (API nhận id này).
 */
export interface DrinkDef {
  id: string;
  name: string;
  energy: number;
  price: number;
  /** Màu cốc trong minh họa */
  color: string;
}

const LIST: DrinkDef[] = [
  { id: "nuoc_loc", name: "Nước lọc mát", energy: 20, price: 15, color: "#7dd3fc" },
  { id: "tra_chanh", name: "Trà chanh tươi", energy: 40, price: 30, color: "#facc15" },
  { id: "ca_phe_sua_da", name: "Cà phê sữa đá", energy: 65, price: 50, color: "#a16207" },
  { id: "sinh_to_bo", name: "Sinh tố bơ sáp", energy: 50, price: 40, color: "#84cc16" },
  { id: "tra_sua_full", name: "Trà sữa full topping", energy: 85, price: 65, color: "#d97706" },
  { id: "tang_luc", name: "Nước tăng lực đặc biệt", energy: 100, price: 80, color: "#f43f5e" },
];

export const DRINKS: Record<string, DrinkDef> = Object.fromEntries(LIST.map((d) => [d.id, d]));
export const DRINK_LIST: readonly DrinkDef[] = LIST;

/** Một suất món trên quầy cho nhân viên ăn hồi bao nhiêu năng lượng */
export const DISH_FEED_ENERGY = 50;
