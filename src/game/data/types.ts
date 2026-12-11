/**
 * Kiểu dữ liệu dùng chung cho mini game "Quán Nhỏ Phố Mình" (/nha-hang).
 * Dữ liệu cấu hình (đồ, món, nền, cấp) nằm trong src/game/data; thêm một object vào đó là có đồ/món mới,
 * engine và API đọc theo `kind`/`style` nên không phải sửa gì thêm.
 */

export type Rot = 0 | 1 | 2 | 3;

/** Vai trò của đồ trong mô phỏng */
export type FurnitureKind = "door" | "stove" | "counter" | "table" | "chair" | "trash" | "decor";

/** Cách vẽ (renderer.ts có một hàm vẽ cho mỗi style) */
export type FurnitureStyle =
  | "door"
  | "stove"
  | "stove_pro"
  | "counter"
  | "table_square"
  | "table_round"
  | "table_long"
  | "chair"
  | "chair_cushion"
  | "chair_vip"
  | "trash"
  | "plant"
  | "lamp"
  | "painting";

export interface FurnitureDef {
  id: string;
  name: string;
  kind: FurnitureKind;
  style: FurnitureStyle;
  description: string;
  price: number;
  unlockLevel: number;
  /** Kích thước chiếm ô khi rot = 0 (rot lẻ thì đổi chỗ w/h) */
  w: number;
  h: number;
  /** Màu: thân, mặt trên, điểm nhấn ("#rrggbb") */
  colors: { main: string; top: string; accent: string };
  buyable: boolean;
  sellable: boolean;
  /** "wall": treo trên tường sau (gx = 0 hoặc gy = 0), không chiếm lối đi */
  mount?: "floor" | "wall";
  /** Điểm trang trí cộng vào trần độ nổi tiếng */
  decorBonus?: number;
  /** Hệ số thời gian nấu (bếp): 0.75 = nhanh hơn 25% */
  cookSpeed?: number;
  /** Số loại món quầy bày được cùng lúc */
  capacity?: number;
}

export type DishShape = "plate" | "bowl" | "glass" | "pot" | "roll";

export interface RecipeDef {
  id: string;
  name: string;
  unlockLevel: number;
  cookSeconds: number;
  servings: number;
  sellCoins: number;
  /** Tiền nguyên liệu cho cả mẻ */
  costCoins: number;
  /** EXP mỗi suất bán được */
  expReward: number;
  shape: DishShape;
  color: string;
  accent: string;
}

export type FloorPattern = "checker" | "plank" | "tile" | "diamond";
export type WallPattern = "brick" | "stripe" | "plain" | "panel";

export interface ThemeDef {
  id: string;
  name: string;
  kind: "floor" | "wall";
  pattern: FloorPattern | WallPattern;
  price: number;
  unlockLevel: number;
  colors: { a: string; b: string; line: string };
}

export interface LevelDef {
  level: number;
  /** Tổng EXP cần để đạt cấp này */
  exp: number;
  gridSize: number;
  maxStaff: number;
  maxMenu: number;
}

export interface PlacedItem {
  uid: string;
  itemId: string;
  gx: number;
  gy: number;
  rot: Rot;
}

export interface InventoryItem {
  uid: string;
  itemId: string;
}

export type CookStatus = "COOKING" | "READY";

/** Một mẻ trên bếp, hoặc một chồng món đã bày lên quầy (stoveUid = "ctr:{recipeId}") */
export interface CookSlotView {
  stoveUid: string;
  recipeId: string;
  status: CookStatus;
  startedAt: number;
  finishAt: number;
  servingsLeft: number;
}

export type StaffRole = "CHEF" | "WAITER";
export type StaffStatus = "WORKING" | "RESTING";

export interface StaffView {
  id: string;
  role: StaffRole;
  name: string;
  outfitColor: string;
  energy: number;
  status: StaffStatus;
  speedLevel: number;
  friend: boolean;
}

export interface RestaurantView {
  id: string;
  name: string;
  coins: number;
  exp: number;
  level: number;
  popularity: number;
  gridSize: number;
  wallTheme: string;
  floorTheme: string;
  menuIds: string[];
  layout: PlacedItem[];
  inventory: InventoryItem[];
}

export interface NeighborView {
  id: string;
  name: string;
  owner: string;
  level: number;
  popularity: number;
  helpedToday: boolean;
}

export interface FriendView {
  restaurantId: string;
  name: string;
  restaurant: string;
}

export interface OfflineReport {
  minutes: number;
  served: number;
  coins: number;
  exp: number;
}

export interface GameStateDTO {
  now: number;
  restaurant: RestaurantView;
  cookSlots: CookSlotView[];
  staff: StaffView[];
  neighbors: NeighborView[];
  friends: FriendView[];
  canClaimDaily: boolean;
  offline: OfflineReport | null;
}

export interface VisitDTO {
  now: number;
  restaurant: Omit<RestaurantView, "coins" | "exp" | "inventory">;
  owner: string;
  cookSlots: CookSlotView[];
  staff: StaffView[];
  canHelp: boolean;
  isSelf: boolean;
}

/* ───────── Mô phỏng (client) ───────── */

export interface Vec {
  x: number;
  y: number;
}

export type CustomerState = "passing" | "walkIn" | "seated" | "eating" | "leaving";

export interface SimCustomer {
  id: number;
  pos: Vec;
  path: Vec[];
  state: CustomerState;
  /** Có ý định vào quán khi đi ngang cửa */
  wantsIn: boolean;
  shirt: string;
  pants: string;
  hair: string;
  skin: string;
  chairUid: string | null;
  order: string | null;
  patience: number;
  maxPatience: number;
  waiterId: string | null;
  timer: number;
  angry: boolean;
  step: number;
  facing: 1 | -1;
}

export type StaffTask =
  | { type: "idle" }
  | { type: "collect"; stoveUid: string; phase: "toStove" | "toCounter" }
  | { type: "serve"; customerId: number; recipeId: string; phase: "toCounter" | "toTable" }
  | { type: "clean"; chairUid: string; phase: "toTable" | "toTrash" };

export interface SimStaff {
  id: string;
  role: StaffRole;
  name: string;
  outfit: string;
  energy: number;
  status: StaffStatus;
  speedLevel: number;
  pos: Vec;
  path: Vec[];
  task: StaffTask;
  /** Đang bưng gì (để vẽ) */
  carry: { kind: "dish"; recipeId: string } | { kind: "dirty" } | { kind: "pot"; recipeId: string } | null;
  step: number;
  facing: 1 | -1;
  /** Ngủ gật (hết năng lượng) */
  asleep: boolean;
}

export type FloatIcon = "coin" | "star" | "exp" | "none";

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  icon: FloatIcon;
  age: number;
}
