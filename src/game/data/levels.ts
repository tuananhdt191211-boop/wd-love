import type { LevelDef } from "./types";

/** Bảng cấp: tổng EXP cần, cạnh sàn (8 → 10 → 12 → 14 → 16), số nhân viên tối đa, số món tối đa trong thực đơn. */
export const LEVELS: readonly LevelDef[] = [
  { level: 1, exp: 0, gridSize: 8, maxStaff: 3, maxMenu: 4 },
  { level: 2, exp: 120, gridSize: 8, maxStaff: 3, maxMenu: 4 },
  { level: 3, exp: 350, gridSize: 10, maxStaff: 4, maxMenu: 5 },
  { level: 4, exp: 750, gridSize: 10, maxStaff: 4, maxMenu: 5 },
  { level: 5, exp: 1400, gridSize: 12, maxStaff: 5, maxMenu: 5 },
  { level: 6, exp: 2400, gridSize: 12, maxStaff: 5, maxMenu: 6 },
  { level: 7, exp: 3900, gridSize: 14, maxStaff: 6, maxMenu: 6 },
  { level: 8, exp: 6000, gridSize: 14, maxStaff: 6, maxMenu: 6 },
  { level: 9, exp: 9000, gridSize: 16, maxStaff: 7, maxMenu: 7 },
  { level: 10, exp: 13000, gridSize: 16, maxStaff: 7, maxMenu: 7 },
  { level: 11, exp: 18000, gridSize: 16, maxStaff: 8, maxMenu: 7 },
  { level: 12, exp: 25000, gridSize: 16, maxStaff: 8, maxMenu: 8 },
];

export const MAX_LEVEL = LEVELS[LEVELS.length - 1].level;

export const levelDef = (level: number): LevelDef => LEVELS[Math.min(Math.max(level, 1), MAX_LEVEL) - 1];

export function levelForExp(exp: number): number {
  let lv = 1;
  for (const l of LEVELS) if (exp >= l.exp) lv = l.level;
  return lv;
}

/** Tiến độ trong cấp hiện tại: { into, need } (need = 0 ở cấp cuối) */
export function levelProgress(exp: number) {
  const lv = levelForExp(exp);
  const cur = levelDef(lv);
  const next = LEVELS[lv];
  if (!next) return { level: lv, into: 0, need: 0 };
  return { level: lv, into: exp - cur.exp, need: next.exp - cur.exp };
}

/** Giá thuê theo vai, tiền cho ăn, phần thưởng ghé quán */
export const STAFF_HIRE_COST = { CHEF: 150, WAITER: 120, CLEANER: 100, ENTERTAINER: 180 } as const;
export const STAFF_ROLE_LABEL = { CHEF: "Đầu bếp", WAITER: "Phục vụ", CLEANER: "Tạp vụ", ENTERTAINER: "Hoạt náo viên" } as const;
export const FEED_COST = 25;
export const VISIT_REWARD = {
  CLEAN: { visitor: 35, host: 25 },
  SWEEP: { visitor: 20, host: 0 },
  EAT: { visitor: 0, host: 0 },
} as const;
export const OFFLINE_MAX_HOURS = 8;
export const QUIZ_PER_DAY = 3;
export const MAX_OPEN_TRADES = 5;
export const MAX_FRIENDS = 100;
