import type { ThemeDef } from "./types";

/**
 * 4 bộ chủ đề đồng bộ tường + sàn + tiểu cảnh vỉa hè. Có thể phối: tường (và vỉa hè) theo wallTheme, sàn theo floorTheme.
 * Thêm bộ mới: thêm một mục với pattern/street.style renderer đã biết.
 */
const LIST: ThemeDef[] = [
  {
    id: "viet_classic",
    name: "Quán Việt cổ điển",
    description: "Tường vàng vôi, gạch bông, đèn lồng và ghế nhựa vỉa hè.",
    price: 0,
    unlockLevel: 1,
    wall: { pattern: "plain", a: "#fde68a", b: "#a16207", line: "#b45309" },
    floor: { pattern: "diamond", a: "#fef3c7", b: "#ea580c", line: "#c2410c" },
    street: { style: "viet", accent: "#dc2626", sign: "#b91c1c" },
  },
  {
    id: "milk_tea",
    name: "Trà sữa hiện đại",
    description: "Sọc pastel, sàn gỗ sáng, biển neon và ô che nắng.",
    price: 220,
    unlockLevel: 2,
    wall: { pattern: "stripe", a: "#fce7f3", b: "#ccfbf1", line: "#f9a8d4" },
    floor: { pattern: "plank", a: "#f5deb3", b: "#ead2a4", line: "#c8a97a" },
    street: { style: "milktea", accent: "#ec4899", sign: "#14b8a6" },
  },
  {
    id: "japanese",
    name: "Nhà hàng Nhật",
    description: "Vách giấy shoji, chiếu tatami, rèm noren và tre.",
    price: 380,
    unlockLevel: 4,
    wall: { pattern: "shoji", a: "#fefce8", b: "#78350f", line: "#57534e" },
    floor: { pattern: "tatami", a: "#d9f99d", b: "#bef264", line: "#65a30d" },
    street: { style: "japanese", accent: "#1e3a8a", sign: "#7f1d1d" },
  },
  {
    id: "european",
    name: "Bistro châu Âu",
    description: "Tường gạch đỏ, sàn caro đen trắng, đèn đường và hộp hoa.",
    price: 520,
    unlockLevel: 6,
    wall: { pattern: "brick", a: "#b45309", b: "#92400e", line: "#fde68a" },
    floor: { pattern: "checker", a: "#fafaf9", b: "#292524", line: "#57534e" },
    street: { style: "european", accent: "#166534", sign: "#14532d" },
  },
];

export const THEMES: Record<string, ThemeDef> = Object.fromEntries(LIST.map((t) => [t.id, t]));
export const THEME_LIST: readonly ThemeDef[] = LIST;
export const DEFAULT_THEME = "viet_classic";

/** Id cũ của bản đầu (tường/sàn riêng lẻ) */
const ALIAS: Record<string, string> = {
  cream_brick: "viet_classic",
  wood_checker: "viet_classic",
  sage_stripe: "milk_tea",
  blush_plain: "milk_tea",
  terracotta: "viet_classic",
  mint_tile: "milk_tea",
  oak_plank: "european",
  navy_panel: "european",
};

export const themeDef = (id: string): ThemeDef => THEMES[id] ?? THEMES[ALIAS[id] ?? DEFAULT_THEME];
