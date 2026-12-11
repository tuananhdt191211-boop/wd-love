import type { LevelDef } from "./types";

/** Bảng cấp: tổng EXP cần, cạnh sàn, số nhân viên tối đa, số món tối đa trong thực đơn. */
export const LEVELS: readonly LevelDef[] = [
  { level: 1, exp: 0, gridSize: 8, maxStaff: 2, maxMenu: 4 },
  { level: 2, exp: 120, gridSize: 8, maxStaff: 3, maxMenu: 4 },
  { level: 3, exp: 350, gridSize: 10, maxStaff: 3, maxMenu: 5 },
  { level: 4, exp: 750, gridSize: 10, maxStaff: 4, maxMenu: 5 },
  { level: 5, exp: 1400, gridSize: 12, maxStaff: 4, maxMenu: 5 },
  { level: 6, exp: 2400, gridSize: 12, maxStaff: 5, maxMenu: 6 },
  { level: 7, exp: 3900, gridSize: 14, maxStaff: 5, maxMenu: 6 },
  { level: 8, exp: 6000, gridSize: 14, maxStaff: 6, maxMenu: 6 },
  { level: 9, exp: 9000, gridSize: 14, maxStaff: 6, maxMenu: 6 },
  { level: 10, exp: 13000, gridSize: 14, maxStaff: 7, maxMenu: 6 },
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

/** Giá thuê và tiền cho ăn */
export const STAFF_HIRE_COST = { CHEF: 150, WAITER: 120 } as const;
export const FEED_COST = 25;
export const VISIT_REWARD = { visitor: 35, host: 25 } as const;
export const OFFLINE_MAX_HOURS = 4;
