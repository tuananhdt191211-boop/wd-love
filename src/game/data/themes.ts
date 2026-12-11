import type { ThemeDef } from "./types";

/** Gạch nền và màu tường. Thêm mẫu mới: thêm một mục với pattern renderer đã biết. */
const LIST: ThemeDef[] = [
  { id: "wood_checker", name: "Sàn gỗ caro", kind: "floor", pattern: "checker", price: 0, unlockLevel: 1, colors: { a: "#e9c28b", b: "#d6a86a", line: "#b98a4f" } },
  { id: "terracotta", name: "Gạch tàu đỏ", kind: "floor", pattern: "tile", price: 150, unlockLevel: 2, colors: { a: "#d4704a", b: "#e08a63", line: "#a94f2f" } },
  { id: "mint_tile", name: "Gạch bông xanh bạc hà", kind: "floor", pattern: "diamond", price: 260, unlockLevel: 3, colors: { a: "#d1fae5", b: "#6ee7b7", line: "#34d399" } },
  { id: "oak_plank", name: "Ván sồi dài", kind: "floor", pattern: "plank", price: 380, unlockLevel: 5, colors: { a: "#c08552", b: "#a86b3c", line: "#7c4a25" } },

  { id: "cream_brick", name: "Gạch kem", kind: "wall", pattern: "brick", price: 0, unlockLevel: 1, colors: { a: "#fdf0d5", b: "#f4dcb0", line: "#d9b98a" } },
  { id: "sage_stripe", name: "Sọc xanh lá mạ", kind: "wall", pattern: "stripe", price: 140, unlockLevel: 2, colors: { a: "#dcfce7", b: "#bbf7d0", line: "#86efac" } },
  { id: "blush_plain", name: "Hồng phấn", kind: "wall", pattern: "plain", price: 220, unlockLevel: 3, colors: { a: "#ffe4e6", b: "#fecdd3", line: "#fda4af" } },
  { id: "navy_panel", name: "Ốp gỗ xanh đêm", kind: "wall", pattern: "panel", price: 360, unlockLevel: 5, colors: { a: "#334155", b: "#78350f", line: "#1e293b" } },
];

export const THEMES: Record<string, ThemeDef> = Object.fromEntries(LIST.map((t) => [t.id, t]));

export const FLOOR_THEMES: readonly ThemeDef[] = LIST.filter((t) => t.kind === "floor");
export const WALL_THEMES: readonly ThemeDef[] = LIST.filter((t) => t.kind === "wall");

export const DEFAULT_FLOOR = "wood_checker";
export const DEFAULT_WALL = "cream_brick";

export const themeDef = (id: string): ThemeDef | undefined => THEMES[id];
