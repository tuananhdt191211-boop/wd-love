import { Application, Container, Graphics, Sprite, Text, type TextStyleOptions } from "pixi.js";
import { FURNITURE } from "../data/furniture";
import { RECIPES } from "../data/recipes";
import { themeDef } from "../data/themes";
import type { FurnitureDef, PlacedItem, RecipeDef, SimCustomer, SimStaff, ThemeDef } from "../data/types";
import { Chibi, lookKey, type CharacterLook } from "./characterRenderer";
import { staffBase } from "./look";
import { cellKey, cellsOf, footprint, gridToScreen, screenToGrid, zOf, type Cell } from "./iso";
import { seatsOf } from "./pathfinding";
import type { Simulation } from "./simulation";
import { dishTexture, preloadDishTextures } from "./textures";

/**
 * Bộ vẽ PixiJS v8: vỉa hè, tường, sàn isometric, nội thất 2.5D (vẽ bằng Graphics, không dùng ảnh),
 * nhân vật chibi (characterRenderer.ts), bong bóng gọi món có vòng kiên nhẫn, chữ bay, hạt hiệu ứng
 * (khói bếp, ánh đèn, bong bóng bể cá, nốt nhạc), nắng xiên, bóng tiếp đất,
 * camera kéo/zoom (chuột, bánh xe, chạm 1–2 ngón).
 * Mỗi khối có ba mặt: trên sáng, trái trung tính, phải tối, viền nâu mảnh #3f2e21.
 * Đồ nhiều ô được vẽ thành từng lát theo ô để sắp xếp độ sâu đúng khi nhân vật đi ngang.
 */

export interface SceneSpec {
  gridSize: number;
  layout: readonly PlacedItem[];
  wallTheme: string;
  floorTheme: string;
  /** Tên quán trên biển hiệu */
  name: string;
  /** 0–5 sao */
  stars: number;
  /** Rác trên vỉa hè (chưa ai quét hôm nay) */
  litter: boolean;
}

export interface BuildOverlay {
  selectedUid: string | null;
  ghost: PlacedItem | null;
  ghostValid: boolean;
}

export interface TapInfo {
  gx: number;
  gy: number;
  itemUid: string | null;
  staffId: string | null;
  /** Chuột dưới điểm chạm (chạm để đuổi) */
  pestId: number | null;
}

export interface RendererCallbacks {
  onTap: (t: TapInfo) => void;
  /** true = bắt đầu kéo đồ (không pan camera) */
  onDragStart?: (t: TapInfo) => boolean;
  onDragMove?: (cell: Cell) => void;
  onDragEnd?: (cell: Cell) => void;
  /** Đồng xu / EXP vừa rơi ra ở quán mình (tọa độ trong canvas) để HUD cho bay vào ví */
  onReward?: (kind: "coin" | "exp", x: number, y: number) => void;
}

/** Nguồn hạt hiệu ứng (tọa độ world) */
interface Emitter {
  kind: "smoke" | "glow" | "bubbles" | "notes" | "candle" | "sparkle" | "spray" | "petals";
  x: number;
  y: number;
  seed: number;
  color: number;
}

const WALL_H = 100;
const OUTLINE = 0x3f2e21;
const FONT = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/* ───────── Màu ───────── */

const hex = (c: string) => parseInt(c.replace("#", ""), 16);
function shade(c: string | number, f: number) {
  const n = typeof c === "number" ? c : hex(c);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return (r << 16) | (g << 8) | b;
}

const P = (gx: number, gy: number, z = 0) => {
  const s = gridToScreen(gx, gy);
  return { x: s.x, y: s.y - z };
};

const flat = (...pts: { x: number; y: number }[]) => pts.flatMap((p) => [p.x, p.y]);

/* ───────── Khối lăng trụ isometric ───────── */

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function prism(g: Graphics, b: Box, z0: number, z1: number, top: string | number, side: string | number, alpha = 1) {
  const L0 = P(b.x, b.y + b.h, z0);
  const B0 = P(b.x + b.w, b.y + b.h, z0);
  const R0 = P(b.x + b.w, b.y, z0);
  const T1 = P(b.x, b.y, z1);
  const R1 = P(b.x + b.w, b.y, z1);
  const B1 = P(b.x + b.w, b.y + b.h, z1);
  const L1 = P(b.x, b.y + b.h, z1);
  const thin = Math.min(b.w, b.h) < 0.12;
  const line = { width: thin ? 0.6 : 1, color: OUTLINE, alpha: 0.45 * alpha };
  g.poly(flat(L1, B1, B0, L0)).fill({ color: shade(side, 0.86), alpha }).stroke(line);
  g.poly(flat(B1, R1, R0, B0)).fill({ color: shade(side, 0.66), alpha }).stroke(line);
  g.poly(flat(T1, R1, B1, L1)).fill({ color: shade(top, 1.07), alpha }).stroke(line);
  // Vệt sáng mép trên (ánh nắng từ trái)
  if (!thin && z1 - z0 >= 4) g.moveTo(L1.x, L1.y).lineTo(T1.x, T1.y).stroke({ width: 1, color: 0xffffff, alpha: 0.35 * alpha });
}

/** Mặt trên (hình thoi) ở độ cao z */
function rhombus(g: Graphics, b: Box, z: number, color: string | number, alpha = 1) {
  g.poly(flat(P(b.x, b.y, z), P(b.x + b.w, b.y, z), P(b.x + b.w, b.y + b.h, z), P(b.x, b.y + b.h, z))).fill({ color, alpha });
}

function ellipseAt(g: Graphics, gx: number, gy: number, z: number, rx: number, ry: number, color: string | number, alpha = 1) {
  const p = P(gx, gy, z);
  g.ellipse(p.x, p.y, rx, ry).fill({ color, alpha });
}

/** Lát của đồ vật trên một ô: hộp đã chừa mép ở các cạnh không giáp ô cùng món */
interface Piece {
  cell: Cell;
  box: (inset: number) => Box;
  /** Ô này là góc ngoài (để vẽ chân bàn…) theo hướng */
  edge: { x0: boolean; x1: boolean; y0: boolean; y1: boolean };
}

function piecesOf(item: PlacedItem, def: FurnitureDef): Piece[] {
  const cells = cellsOf(item, def);
  const own = new Set(cells.map((c) => cellKey(c.gx, c.gy)));
  return cells.map((c) => {
    const edge = {
      x0: !own.has(cellKey(c.gx - 1, c.gy)),
      x1: !own.has(cellKey(c.gx + 1, c.gy)),
      y0: !own.has(cellKey(c.gx, c.gy - 1)),
      y1: !own.has(cellKey(c.gx, c.gy + 1)),
    };
    return {
      cell: c,
      edge,
      box: (ins: number) => {
        const x0 = edge.x0 ? ins : 0;
        const x1 = edge.x1 ? ins : 0;
        const y0 = edge.y0 ? ins : 0;
        const y1 = edge.y1 ? ins : 0;
        return { x: c.gx + x0, y: c.gy + y0, w: 1 - x0 - x1, h: 1 - y0 - y1 };
      },
    };
  });
}

/** Chiều cao hình vẽ để bấm trúng đồ cao */
const HEIGHT: Record<FurnitureDef["style"], number> = {
  door: 90,
  stove: 34,
  stove_pro: 36,
  counter: 30,
  table_square: 26,
  table_round: 26,
  table_long: 26,
  chair: 32,
  chair_cushion: 32,
  chair_vip: 36,
  trash: 30,
  plant: 44,
  lamp: 60,
  painting: 0,
  toilet: 70,
  lounge: 30,
  mat: 4,
  jukebox: 52,
  lantern: 58,
  aquarium: 46,
  trophy: 50,
  fountain: 50,
  peach_tree: 72,
  stage_vip: 10,
};

/* ───────── Món ăn ───────── */

export function drawDish(g: Graphics, x: number, y: number, r: RecipeDef | undefined, scale = 1) {
  const s = scale;
  if (!r) {
    g.ellipse(x, y, 9 * s, 4.5 * s).fill(0xffffff).stroke({ width: 1, color: 0xd6d3d1 });
    return;
  }
  switch (r.shape) {
    case "bowl":
      g.ellipse(x, y + 1 * s, 9 * s, 5 * s).fill(0xffffff).stroke({ width: 1, color: 0xd6d3d1 });
      g.poly([x - 9 * s, y, x + 9 * s, y, x + 6 * s, y + 7 * s, x - 6 * s, y + 7 * s]).fill(0xf5f5f4);
      g.ellipse(x, y, 8 * s, 3.6 * s).fill(hex(r.color));
      g.circle(x - 3 * s, y - 0.5 * s, 2 * s).fill(hex(r.accent));
      g.circle(x + 3 * s, y, 1.6 * s).fill(0x16a34a);
      break;
    case "glass":
      g.ellipse(x + 6 * s, y + 6 * s, 6 * s, 2.5 * s).fill(0x78350f);
      g.roundRect(x - 4 * s, y - 8 * s, 8 * s, 13 * s, 2 * s).fill({ color: 0xffffff, alpha: 0.9 });
      g.roundRect(x - 3 * s, y - 4 * s, 6 * s, 8 * s, 1.5 * s).fill(hex(r.color));
      g.circle(x + 2 * s, y - 7 * s, 2.2 * s).fill(hex(r.accent));
      break;
    case "pot":
      g.ellipse(x, y + 4 * s, 10 * s, 4 * s).fill(0x44403c);
      g.roundRect(x - 9 * s, y - 3 * s, 18 * s, 8 * s, 3 * s).fill(0x57534e);
      g.ellipse(x, y - 3 * s, 9 * s, 3.6 * s).fill(hex(r.color));
      g.circle(x - 3 * s, y - 3 * s, 1.8 * s).fill(hex(r.accent));
      g.circle(x + 3 * s, y - 2.5 * s, 1.6 * s).fill(0xfef3c7);
      break;
    case "roll":
      g.ellipse(x, y + 1 * s, 10 * s, 5 * s).fill(0xffffff).stroke({ width: 1, color: 0xd6d3d1 });
      for (const dx of [-5, 0, 5]) {
        g.roundRect(x + (dx - 2.2) * s, y - 4 * s, 4.4 * s, 8 * s, 2 * s).fill(hex(r.color));
        g.circle(x + dx * s, y - 1 * s, 1.3 * s).fill(hex(r.accent));
      }
      break;
    default:
      g.ellipse(x, y + 1 * s, 10 * s, 5 * s).fill(0xffffff).stroke({ width: 1, color: 0xd6d3d1 });
      g.ellipse(x, y, 7 * s, 3.4 * s).fill(hex(r.color));
      g.ellipse(x + 2 * s, y - 0.5 * s, 3 * s, 1.6 * s).fill(hex(r.accent));
  }
}

function drawDirtyPlate(g: Graphics, x: number, y: number) {
  g.ellipse(x, y, 9, 4.5).fill(0xf5f5f4).stroke({ width: 1, color: 0xa8a29e });
  g.circle(x - 3, y - 1, 1.6).fill(0x92400e);
  g.circle(x + 2, y + 1, 1.2).fill(0x78716c);
  g.circle(x + 4, y - 1, 0.9).fill(0x92400e);
}

function drawCoin(g: Graphics, x: number, y: number, r = 6) {
  g.circle(x, y, r).fill(0xfacc15).stroke({ width: 1.5, color: 0xb45309 });
  g.circle(x, y, r * 0.55).stroke({ width: 1, color: 0xca8a04 });
}

/** Tia lấp lánh bốn cánh */
function drawSpark(g: Graphics, x: number, y: number, r: number, color: number, alpha = 1) {
  g.poly([x, y - r, x + r * 0.28, y - r * 0.28, x + r, y, x + r * 0.28, y + r * 0.28, x, y + r, x - r * 0.28, y + r * 0.28, x - r, y, x - r * 0.28, y - r * 0.28]).fill({ color, alpha });
}

/** Vương miện nhỏ (món đặc biệt) */
function drawCrown(g: Graphics, x: number, y: number, s = 1) {
  g.poly([x - 7 * s, y + 4 * s, x - 8 * s, y - 4 * s, x - 3.5 * s, y, x, y - 6 * s, x + 3.5 * s, y, x + 8 * s, y - 4 * s, x + 7 * s, y + 4 * s]).fill(0xfacc15).stroke({ width: 1.2, color: 0xa16207 });
  g.circle(x, y + 1.5 * s, 1.3 * s).fill(0xe11d48);
}

function drawStar(g: Graphics, x: number, y: number, r = 7, color = 0xe11d48) {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(Math.round((x + Math.cos(a) * rr) * 100) / 100, Math.round((y + Math.sin(a) * rr) * 100) / 100);
  }
  g.poly(pts).fill(color);
}

/* ───────── Nội thất ───────── */

function drawStove(g: Graphics, def: FurnitureDef, pc: Piece) {
  const pro = def.style === "stove_pro";
  const b = pc.box(0.08);
  prism(g, b, 0, 30, def.colors.top, def.colors.main);
  // Cửa lò ở mặt phải
  const d0 = P(b.x + b.w, b.y + b.h * 0.2, 22);
  const d1 = P(b.x + b.w, b.y + b.h * 0.8, 22);
  const d2 = P(b.x + b.w, b.y + b.h * 0.8, 6);
  const d3 = P(b.x + b.w, b.y + b.h * 0.2, 6);
  g.poly(flat(d0, d1, d2, d3)).fill(pro ? 0x334155 : 0x57534e);
  g.poly(flat(d0, d1, d2, d3)).stroke({ width: 1, color: pro ? 0x94a3b8 : 0x292524 });
  // Núm vặn ở mặt trái
  for (const t of [0.3, 0.7]) {
    const k = P(b.x + b.w * t, b.y + b.h, 24);
    g.circle(k.x, k.y + 2, 2).fill(hex(def.colors.accent));
  }
  // Họng bếp
  for (const [u, v] of [
    [0.32, 0.5],
    [0.7, 0.5],
  ]) {
    ellipseAt(g, b.x + b.w * u, b.y + b.h * v, 30, 7, 3.5, 0x1c1917);
    ellipseAt(g, b.x + b.w * u, b.y + b.h * v, 30, 4, 2, 0x57534e);
  }
  if (pro) {
    const t0 = P(b.x, b.y, 30);
    const t1 = P(b.x + b.w, b.y, 30);
    g.poly(flat(t0, t1, P(b.x + b.w, b.y, 42), P(b.x, b.y, 42))).fill(0x94a3b8);
  }
}

function drawCounter(g: Graphics, def: FurnitureDef, pc: Piece) {
  const b = pc.box(0.1);
  prism(g, b, 0, 26, def.colors.top, def.colors.main);
  // Viền mặt quầy
  const e0 = P(b.x, b.y + b.h, 26);
  const e1 = P(b.x + b.w, b.y + b.h, 26);
  g.moveTo(e0.x, e0.y + 3).lineTo(e1.x, e1.y + 3).stroke({ width: 2, color: hex(def.colors.accent), alpha: 0.6 });
}

function drawTable(g: Graphics, def: FurnitureDef, pc: Piece) {
  const b = pc.box(0.14);
  const legColor = shade(def.colors.main, 0.8);
  if (def.style === "table_round") {
    const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    prism(g, { x: c.x - 0.06, y: c.y - 0.06, w: 0.12, h: 0.12 }, 0, 20, legColor, def.colors.main);
    ellipseAt(g, c.x, c.y, 0, 12, 5, 0x000000, 0.12);
    ellipseAt(g, c.x, c.y, 18, 26, 13, shade(def.colors.top, 0.82));
    ellipseAt(g, c.x, c.y, 22, 26, 13, def.colors.top);
    ellipseAt(g, c.x, c.y, 22, 26, 13, 0xffffff, 0.15);
    const p = P(c.x, c.y, 22);
    g.ellipse(p.x, p.y, 26, 13).stroke({ width: 1.5, color: hex(def.colors.accent), alpha: 0.5 });
    return;
  }
  // Chân ở các góc ngoài
  const legs: [number, number][] = [];
  if (pc.edge.x0 && pc.edge.y0) legs.push([b.x + 0.04, b.y + 0.04]);
  if (pc.edge.x1 && pc.edge.y0) legs.push([b.x + b.w - 0.12, b.y + 0.04]);
  if (pc.edge.x0 && pc.edge.y1) legs.push([b.x + 0.04, b.y + b.h - 0.12]);
  if (pc.edge.x1 && pc.edge.y1) legs.push([b.x + b.w - 0.12, b.y + b.h - 0.12]);
  for (const [x, y] of legs) prism(g, { x, y, w: 0.08, h: 0.08 }, 0, 20, legColor, def.colors.main);
  prism(g, b, 20, 25, def.colors.top, def.colors.main);
  if (def.style === "table_long") {
    // Khăn trải giữa bàn
    const r = { x: b.x + (pc.edge.x0 ? 0.08 : 0), y: b.y + b.h * 0.32, w: b.w - (pc.edge.x0 ? 0.08 : 0) - (pc.edge.x1 ? 0.08 : 0), h: b.h * 0.36 };
    rhombus(g, r, 25.2, def.colors.accent, 0.85);
  }
}

function drawChair(g: Graphics, def: FurnitureDef, pc: Piece, dir: Cell) {
  const b = pc.box(0.24);
  const vip = def.style === "chair_vip";
  const legColor = shade(def.colors.main, 0.75);
  for (const [x, y] of [
    [b.x, b.y],
    [b.x + b.w - 0.06, b.y],
    [b.x, b.y + b.h - 0.06],
    [b.x + b.w - 0.06, b.y + b.h - 0.06],
  ])
    prism(g, { x, y, w: 0.06, h: 0.06 }, 0, 12, legColor, def.colors.main);
  prism(g, b, 12, vip ? 17 : 15, def.colors.top, def.colors.main);
  // Lưng ghế ở phía xa bàn
  const cx = pc.cell.gx + 0.5;
  const cy = pc.cell.gy + 0.5;
  const back: Box =
    dir.gx !== 0
      ? { x: cx - dir.gx * 0.27 - 0.04, y: b.y, w: 0.08, h: b.h }
      : { x: b.x, y: cy - dir.gy * 0.27 - 0.04, w: b.w, h: 0.08 };
  prism(g, back, 14, vip ? 38 : 32, def.style === "chair" ? def.colors.top : def.colors.top, def.style === "chair" ? def.colors.main : def.colors.top);
  if (vip) {
    const t = P(back.x + back.w / 2, back.y + back.h / 2, 38);
    g.circle(t.x, t.y, 2.5).fill(hex(def.colors.accent));
  }
}

function drawTrash(g: Graphics, def: FurnitureDef, pc: Piece) {
  const b = pc.box(0.16);
  // Bồn rửa
  prism(g, b, 0, 24, 0xe7e5e4, def.colors.main);
  rhombus(g, { x: b.x + 0.1, y: b.y + 0.1, w: b.w - 0.2, h: b.h - 0.2 }, 24.5, 0x93c5fd);
  rhombus(g, { x: b.x + 0.14, y: b.y + 0.14, w: b.w - 0.28, h: b.h - 0.28 }, 24.6, 0xbfdbfe);
  // Vòi nước
  const f = P(b.x + 0.15, b.y + 0.15, 24);
  g.moveTo(f.x, f.y).lineTo(f.x, f.y - 12).lineTo(f.x + 8, f.y - 10).stroke({ width: 2.5, color: 0x78716c });
  // Sọc trang trí
  const s0 = P(b.x, b.y + b.h, 12);
  const s1 = P(b.x + b.w, b.y + b.h, 12);
  g.moveTo(s0.x, s0.y).lineTo(s1.x, s1.y).stroke({ width: 2, color: hex(def.colors.accent) });
}

function drawPlant(g: Graphics, def: FurnitureDef, pc: Piece) {
  const b = pc.box(0.3);
  prism(g, b, 0, 14, shade(def.colors.main, 0.6), def.colors.main);
  const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const leaf = [
    [0, 0, 30, 12],
    [-0.12, 0.05, 24, 9],
    [0.12, -0.05, 25, 9],
    [0.05, 0.12, 22, 8],
    [-0.05, -0.12, 36, 8],
    [0, 0, 40, 7],
  ];
  leaf.forEach(([dx, dy, z, r], i) => {
    const p = P(c.x + dx, c.y + dy, z);
    g.circle(p.x, p.y, r).fill(i % 2 ? hex(def.colors.accent) : hex(def.colors.top));
  });
}

function drawLamp(g: Graphics, def: FurnitureDef, pc: Piece) {
  const c = { x: pc.cell.gx + 0.5, y: pc.cell.gy + 0.5 };
  ellipseAt(g, c.x, c.y, 0, 10, 5, hex(def.colors.main));
  const bot = P(c.x, c.y, 2);
  const top = P(c.x, c.y, 46);
  g.moveTo(bot.x, bot.y).lineTo(top.x, top.y).stroke({ width: 2.5, color: hex(def.colors.main) });
  const s = P(c.x, c.y, 44);
  g.circle(s.x, s.y + 2, 22).fill({ color: hex(def.colors.accent), alpha: 0.12 });
  g.poly([s.x - 13, s.y + 2, s.x + 13, s.y + 2, s.x + 8, s.y - 14, s.x - 8, s.y - 14]).fill(hex(def.colors.top));
  g.poly([s.x - 13, s.y + 2, s.x + 13, s.y + 2, s.x + 8, s.y - 14, s.x - 8, s.y - 14]).stroke({ width: 1, color: hex(def.colors.accent) });
}

function drawPainting(g: Graphics, def: FurnitureDef, item: PlacedItem) {
  const onRight = item.gy === 0;
  const pt = (t: number, z: number) => (onRight ? P(item.gx + t, 0, z) : P(0, item.gy + t, z));
  const frame = flat(pt(0.12, 82), pt(0.88, 82), pt(0.88, 44), pt(0.12, 44));
  g.poly(frame).fill(hex(def.colors.main));
  const inner = flat(pt(0.18, 78), pt(0.82, 78), pt(0.82, 48), pt(0.18, 48));
  g.poly(inner).fill(hex(def.colors.top));
  // Đồi xanh và mặt trời
  g.poly(flat(pt(0.18, 48), pt(0.4, 62), pt(0.6, 54), pt(0.82, 64), pt(0.82, 48))).fill(hex(def.colors.accent));
  const sun = pt(0.66, 70);
  g.circle(sun.x, sun.y, 3.5).fill(0xfde047);
}

function drawDoor(g: Graphics, def: FurnitureDef, pc: Piece) {
  const { gx, gy } = pc.cell;
  rhombus(g, { x: gx + 0.12, y: gy + 0.2, w: 0.76, h: 0.6 }, 0.5, def.colors.accent);
  rhombus(g, { x: gx + 0.18, y: gy + 0.28, w: 0.64, h: 0.44 }, 0.6, shade(def.colors.accent, 1.15));
  // Hai cột và bảng hiệu ở mép vỉa hè
  for (const t of [0.04, 0.9]) prism(g, { x: gx + t, y: gy + 0.94, w: 0.06, h: 0.06 }, 0, 78, def.colors.top, def.colors.main);
  const a = P(gx, gy + 1, 92);
  const b = P(gx + 1, gy + 1, 92);
  const c = P(gx + 1, gy + 1, 74);
  const d = P(gx, gy + 1, 74);
  g.poly(flat(a, b, c, d)).fill(hex(def.colors.accent));
  g.poly(flat(a, b, c, d)).stroke({ width: 2, color: hex(def.colors.top) });
}

/** WC: buồng nhỏ có cửa ở mặt trước, biển "WC" */
function drawToilet(g: Graphics, def: FurnitureDef, pc: Piece) {
  const b = pc.box(0.06);
  prism(g, b, 0, 64, def.colors.top, def.colors.main);
  // Cửa ở mặt trái (hướng người xem)
  const d = (u: number, z: number) => P(b.x + b.w * u, b.y + b.h, z);
  g.poly(flat(d(0.22, 52), d(0.78, 52), d(0.78, 2), d(0.22, 2))).fill(hex(def.colors.top));
  g.poly(flat(d(0.22, 52), d(0.78, 52), d(0.78, 2), d(0.22, 2))).stroke({ width: 1.5, color: hex(def.colors.accent) });
  const k = d(0.7, 26);
  g.circle(k.x, k.y, 1.8).fill(0xfde047);
  // Biển WC trên mặt phải
  const s = (v: number, z: number) => P(b.x + b.w, b.y + b.h * v, z);
  g.poly(flat(s(0.25, 58), s(0.75, 58), s(0.75, 44), s(0.25, 44))).fill(0xffffff);
  const m = s(0.5, 51);
  g.circle(m.x - 3, m.y - 1, 2).fill(hex(def.colors.accent));
  g.circle(m.x + 3, m.y - 1, 2).fill(0xf43f5e);
}

/** Ghế nghỉ dài cho nhân viên, có gối và ly nước */
function drawLounge(g: Graphics, def: FurnitureDef, pc: Piece) {
  const b = pc.box(0.12);
  prism(g, b, 0, 14, shade(def.colors.main, 0.8), def.colors.accent);
  prism(g, b, 14, 20, def.colors.top, def.colors.main);
  if (pc.edge.x0 || pc.edge.y0) {
    const back: Box = pc.edge.x0 && !pc.edge.x1 ? { x: b.x, y: b.y, w: 0.14, h: b.h } : { x: b.x, y: b.y, w: b.w, h: 0.14 };
    prism(g, back, 20, 36, def.colors.top, def.colors.main);
  }
  if (pc.edge.x1 && pc.edge.y1) {
    const p = P(b.x + b.w * 0.6, b.y + b.h * 0.5, 22);
    g.ellipse(p.x, p.y, 8, 4).fill(0xffffff);
  }
}

/** Thảm biểu diễn cho hoạt náo viên */
function drawMat(g: Graphics, def: FurnitureDef, pc: Piece) {
  const b = pc.box(0.05);
  rhombus(g, b, 0.6, def.colors.main);
  rhombus(g, { x: b.x + 0.1, y: b.y + 0.1, w: b.w - 0.2, h: b.h - 0.2 }, 0.7, def.colors.accent);
  const c = P(b.x + b.w / 2, b.y + b.h / 2, 1);
  drawStar(g, c.x, c.y, 8, hex(def.colors.top));
}

function drawJukebox(g: Graphics, def: FurnitureDef, pc: Piece) {
  const b = pc.box(0.18);
  prism(g, b, 0, 40, def.colors.top, def.colors.main);
  const f = (u: number, z: number) => P(b.x + b.w * u, b.y + b.h, z);
  // Mái vòm và loa
  const top = f(0.5, 46);
  g.ellipse(top.x, top.y, 15, 9).fill(hex(def.colors.top));
  g.ellipse(top.x, top.y, 11, 6).fill(hex(def.colors.accent));
  g.poly(flat(f(0.15, 30), f(0.85, 30), f(0.85, 18), f(0.15, 18))).fill(0x1c1917);
  for (const u of [0.3, 0.5, 0.7]) {
    const p = f(u, 24);
    g.circle(p.x, p.y, 2.4).fill(hex(def.colors.top));
  }
  const s = f(0.5, 10);
  g.circle(s.x, s.y, 4).fill(0x44403c).stroke({ width: 1, color: hex(def.colors.top) });
}

function drawLantern(g: Graphics, def: FurnitureDef, pc: Piece) {
  const c = { x: pc.cell.gx + 0.5, y: pc.cell.gy + 0.5 };
  ellipseAt(g, c.x, c.y, 0, 9, 4.5, hex(def.colors.main));
  const bot = P(c.x, c.y, 2);
  const top = P(c.x, c.y, 52);
  g.moveTo(bot.x, bot.y).lineTo(top.x, top.y).stroke({ width: 2.5, color: hex(def.colors.main) });
  g.moveTo(top.x, top.y).lineTo(top.x + 10, top.y).stroke({ width: 2, color: hex(def.colors.main) });
  const l = { x: top.x + 10, y: top.y + 14 };
  g.circle(l.x, l.y, 16).fill({ color: hex(def.colors.accent), alpha: 0.15 });
  g.ellipse(l.x, l.y, 9, 11).fill(hex(def.colors.top));
  for (const dx of [-4, 0, 4]) g.moveTo(l.x + dx, l.y - 10).lineTo(l.x + dx, l.y + 10).stroke({ width: 0.8, color: 0x7f1d1d, alpha: 0.6 });
  g.rect(l.x - 4, l.y - 13, 8, 3).fill(hex(def.colors.accent));
  g.rect(l.x - 4, l.y + 10, 8, 3).fill(hex(def.colors.accent));
  g.moveTo(l.x, l.y + 13).lineTo(l.x, l.y + 19).stroke({ width: 1.5, color: hex(def.colors.accent) });
}

function drawAquarium(g: Graphics, def: FurnitureDef, pc: Piece) {
  const b = pc.box(0.1);
  prism(g, b, 0, 18, def.colors.main, def.colors.main);
  prism(g, b, 18, 44, def.colors.top, def.colors.top, 0.55);
  rhombus(g, b, 44, 0x0ea5e9, 0.5);
  const w = P(b.x + b.w * 0.3, b.y + b.h, 20);
  g.moveTo(w.x, w.y).quadraticCurveTo(w.x + 3, w.y - 8, w.x - 1, w.y - 14).stroke({ width: 2, color: 0x16a34a });
}

/** Cá bơi trong bể (vẽ lại theo thời gian) */
function drawFish(g: Graphics, def: FurnitureDef, pc: Piece, t: number) {
  const b = pc.box(0.1);
  const seed = pc.cell.gx * 3 + pc.cell.gy;
  for (let i = 0; i < 2; i++) {
    const u = (Math.sin(t * 0.8 + seed + i * 2) + 1) / 2;
    const p = P(b.x + b.w * (0.2 + u * 0.6), b.y + b.h, 26 + i * 9);
    const dir = Math.cos(t * 0.8 + seed + i * 2) > 0 ? 1 : -1;
    const color = hex(i ? "#fde047" : def.colors.accent);
    g.ellipse(p.x, p.y, 4, 2.4).fill(color);
    g.poly([p.x - dir * 4, p.y, p.x - dir * 7, p.y - 2.5, p.x - dir * 7, p.y + 2.5]).fill(color);
  }
}

/* ───────── Đồ thành tựu (chỉ nhận qua thành tựu) ───────── */

/** Cúp vàng trên bục gỗ */
function drawTrophy(g: Graphics, def: FurnitureDef, pc: Piece) {
  const b = pc.box(0.26);
  prism(g, b, 0, 16, shade(def.colors.main, 1.2), def.colors.main);
  const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const base = P(c.x, c.y, 16);
  const gold = hex(def.colors.top);
  g.roundRect(base.x - 7, base.y - 5, 14, 5, 1.5).fill(shade(gold, 0.8)).stroke({ width: 1, color: OUTLINE, alpha: 0.5 });
  g.rect(base.x - 1.6, base.y - 13, 3.2, 8).fill(shade(gold, 0.85));
  const cup = { x: base.x, y: base.y - 22 };
  g.poly([cup.x - 10, cup.y - 10, cup.x + 10, cup.y - 10, cup.x + 6, cup.y + 6, cup.x - 6, cup.y + 6]).fill(gold).stroke({ width: 1, color: OUTLINE, alpha: 0.55 });
  for (const sx of [-1, 1]) g.moveTo(cup.x + sx * 9, cup.y - 7).quadraticCurveTo(cup.x + sx * 16, cup.y - 4, cup.x + sx * 7, cup.y + 3).stroke({ width: 2, color: shade(gold, 0.85) });
  g.ellipse(cup.x, cup.y - 10, 10, 2.6).fill(shade(gold, 1.15));
  g.poly([cup.x - 6, cup.y - 7, cup.x - 3, cup.y - 7, cup.x - 4, cup.y + 3, cup.x - 6, cup.y + 3]).fill({ color: 0xffffff, alpha: 0.45 });
  drawStar(g, cup.x + 1, cup.y - 1, 4, 0xfef9c3);
}

/** Đài phun nước hai tầng, vẽ theo từng ô (bồn) + tháp giữa ở ô giáp tâm */
function drawFountain(g: Graphics, def: FurnitureDef, pc: Piece, center: { x: number; y: number }) {
  const b = pc.box(0.08);
  prism(g, b, 0, 12, def.colors.main, def.colors.main);
  const inner: Box = { x: b.x + (pc.edge.x0 ? 0.1 : 0), y: b.y + (pc.edge.y0 ? 0.1 : 0), w: b.w - (pc.edge.x0 ? 0.1 : 0) - (pc.edge.x1 ? 0.1 : 0), h: b.h - (pc.edge.y0 ? 0.1 : 0) - (pc.edge.y1 ? 0.1 : 0) };
  rhombus(g, inner, 12.2, def.colors.accent, 0.85);
  rhombus(g, { x: inner.x + 0.08, y: inner.y + 0.08, w: inner.w - 0.16, h: inner.h - 0.16 }, 12.3, def.colors.top, 0.45);
  // Tháp giữa nằm ở góc trong của ô này; chỉ vẽ ở ô có góc (x1,y1) chạm tâm để không vẽ lặp
  if (Math.abs(pc.cell.gx + 1 - center.x) < 0.01 && Math.abs(pc.cell.gy + 1 - center.y) < 0.01) {
    prism(g, { x: center.x - 0.12, y: center.y - 0.12, w: 0.24, h: 0.24 }, 12, 34, def.colors.top, def.colors.main);
    ellipseAt(g, center.x, center.y, 34, 18, 8, shade(def.colors.main, 0.9));
    ellipseAt(g, center.x, center.y, 35, 15, 6.5, def.colors.accent);
    prism(g, { x: center.x - 0.05, y: center.y - 0.05, w: 0.1, h: 0.1 }, 35, 46, def.colors.top, def.colors.main);
    const t = P(center.x, center.y, 48);
    g.circle(t.x, t.y, 3.6).fill(0xe0f2fe).stroke({ width: 1, color: OUTLINE, alpha: 0.4 });
  }
}

/** Cây đào trong chậu, hoa hồng và bao lì xì đỏ */
function drawPeachTree(g: Graphics, def: FurnitureDef, pc: Piece) {
  const b = pc.box(0.28);
  prism(g, b, 0, 14, 0xfacc15, 0xb91c1c);
  const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const root = P(c.x, c.y, 14);
  const trunk = hex(def.colors.main);
  g.moveTo(root.x, root.y).quadraticCurveTo(root.x - 6, root.y - 20, root.x - 2, root.y - 36).stroke({ width: 3.4, color: trunk });
  g.moveTo(root.x - 3, root.y - 22).quadraticCurveTo(root.x + 8, root.y - 30, root.x + 12, root.y - 44).stroke({ width: 2.2, color: trunk });
  g.moveTo(root.x - 2, root.y - 34).quadraticCurveTo(root.x - 12, root.y - 42, root.x - 14, root.y - 52).stroke({ width: 1.8, color: trunk });
  const blossoms: [number, number, number][] = [
    [-14, -52, 0], [-8, -46, 1], [-3, -40, 0], [4, -36, 1], [12, -44, 0], [8, -52, 1], [-2, -56, 0], [16, -38, 1], [-12, -40, 1], [2, -48, 0], [-18, -46, 0], [10, -30, 0],
  ];
  for (const [dx, dy, k] of blossoms) {
    const col = k ? hex(def.colors.accent) : hex(def.colors.top);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.circle(root.x + dx + Math.round(Math.cos(a) * 25) / 10, root.y + dy + Math.round(Math.sin(a) * 25) / 10, 2).fill(col);
    }
    g.circle(root.x + dx, root.y + dy, 1.1).fill(0xfde047);
  }
  for (const [dx, dy] of [
    [-6, -30],
    [9, -40],
  ]) {
    g.moveTo(root.x + dx, root.y + dy - 4).lineTo(root.x + dx, root.y + dy).stroke({ width: 0.8, color: 0xb45309 });
    g.roundRect(root.x + dx - 2.6, root.y + dy, 5.2, 7, 1).fill(0xdc2626).stroke({ width: 0.8, color: 0xfacc15 });
  }
}

/** Sân khấu tròn thấp có đèn viền và ngôi sao (đi qua được như thảm) */
function drawStageVip(g: Graphics, def: FurnitureDef, pc: Piece) {
  const c = { x: pc.cell.gx + 0.5, y: pc.cell.gy + 0.5 };
  ellipseAt(g, c.x, c.y, 0, 30, 15, shade(def.colors.main, 0.7));
  ellipseAt(g, c.x, c.y, 4, 30, 15, def.colors.main);
  ellipseAt(g, c.x, c.y, 5, 26, 13, def.colors.top);
  const p = P(c.x, c.y, 5);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.circle(p.x + Math.round(Math.cos(a) * 280) / 10, p.y + Math.round(Math.sin(a) * 140) / 10, 1.6).fill(i % 2 ? hex(def.colors.accent) : 0xffffff);
  }
  drawStar(g, p.x, p.y, 9, hex(def.colors.accent));
}

/* ───────── Vỉa hè chung: đèn đường, chậu hoa ───────── */

function drawStreetLamp(g: Graphics, gx: number, gy: number) {
  ellipseAt(g, gx, gy, 0, 12, 5, OUTLINE, 0.18);
  prism(g, { x: gx - 0.12, y: gy - 0.12, w: 0.24, h: 0.24 }, 0, 8, 0x475569, 0x334155);
  const b = P(gx, gy, 8);
  const t = P(gx, gy, 84);
  g.moveTo(b.x, b.y).lineTo(t.x, t.y).stroke({ width: 4, color: 0x1f2937 });
  g.moveTo(b.x - 1, b.y).lineTo(t.x - 1, t.y).stroke({ width: 1, color: 0x64748b });
  // Cần đèn cong + chao đèn
  g.moveTo(t.x, t.y).quadraticCurveTo(t.x + 2, t.y - 10, t.x + 12, t.y - 8).stroke({ width: 3, color: 0x1f2937 });
  const h = { x: t.x + 12, y: t.y - 4 };
  g.poly([h.x - 8, h.y, h.x + 8, h.y, h.x + 5, h.y - 8, h.x - 5, h.y - 8]).fill(0x1f2937).stroke({ width: 1, color: OUTLINE, alpha: 0.6 });
  g.ellipse(h.x, h.y + 1, 6, 3).fill(0xfef3c7);
  g.circle(h.x, h.y + 2, 3).fill(0xffffff);
}

function drawPlanter(g: Graphics, gx: number, gy: number, accent: number) {
  ellipseAt(g, gx, gy, 0, 13, 5.5, OUTLINE, 0.16);
  prism(g, { x: gx - 0.22, y: gy - 0.22, w: 0.44, h: 0.44 }, 0, 14, 0xb45309, 0xc2703d);
  const r0 = P(gx - 0.22, gy + 0.22, 9);
  const r1 = P(gx + 0.22, gy + 0.22, 9);
  g.moveTo(r0.x, r0.y).lineTo(r1.x, r1.y).stroke({ width: 2, color: 0xfde68a, alpha: 0.7 });
  const c = P(gx, gy, 16);
  for (const [dx, dy, r] of [
    [-7, 0, 6],
    [6, -1, 6],
    [0, -5, 7],
    [-3, -10, 5],
    [5, -9, 5],
  ])
    g.circle(c.x + dx, c.y + dy, r).fill(0x4ade80).stroke({ width: 1, color: 0x166534, alpha: 0.5 });
  for (const [dx, dy, col] of [
    [-6, -4, accent],
    [4, -7, 0xfde047],
    [-1, -12, 0xffffff],
    [7, -2, accent],
    [-3, 2, 0xf472b6],
  ] as const) {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      g.circle(c.x + dx + Math.round(Math.cos(a) * 22) / 10, c.y + dy + Math.round(Math.sin(a) * 22) / 10, 1.7).fill(col);
    }
    g.circle(c.x + dx, c.y + dy, 1.2).fill(0xf59e0b);
  }
}

/* ───────── Tiểu cảnh vỉa hè theo chủ đề ───────── */

function drawStreetProp(g: Graphics, style: ThemeDef["street"]["style"], accent: string, gx: number, gy: number, variant: number) {
  const c = P(gx, gy);
  switch (style) {
    case "viet": {
      if (variant === 0) {
        // Xe đẩy bánh mì
        prism(g, { x: gx - 0.4, y: gy - 0.25, w: 0.8, h: 0.5 }, 10, 34, 0xfef3c7, accent);
        prism(g, { x: gx - 0.4, y: gy - 0.25, w: 0.8, h: 0.5 }, 34, 52, 0xffffff, 0xbae6fd, 0.55);
        for (const dx of [-0.3, 0.3]) {
          const w = P(gx + dx, gy + 0.25, 6);
          g.circle(w.x, w.y, 6).fill(0x292524);
          g.circle(w.x, w.y, 2).fill(0xa8a29e);
        }
      } else {
        // Ghế nhựa đỏ
        for (const [dx, dy] of [
          [-0.2, 0],
          [0.25, 0.1],
        ]) {
          prism(g, { x: gx + dx - 0.12, y: gy + dy - 0.12, w: 0.24, h: 0.24 }, 0, 14, accent, accent);
        }
      }
      return;
    }
    case "milktea": {
      // Ô che nắng sọc + bàn tròn
      ellipseAt(g, gx, gy, 0, 16, 8, 0x000000, 0.12);
      prism(g, { x: gx - 0.04, y: gy - 0.04, w: 0.08, h: 0.08 }, 0, 62, 0xffffff, 0xe7e5e4);
      ellipseAt(g, gx, gy, 20, 15, 7.5, 0xffffff);
      const top = P(gx, gy, 66);
      for (let i = 0; i < 8; i++) {
        const a0 = (i / 8) * Math.PI * 2;
        const a1 = ((i + 1) / 8) * Math.PI * 2;
        g.poly([top.x, top.y - 8, top.x + Math.round(Math.cos(a0) * 34), top.y + Math.round(Math.sin(a0) * 17), top.x + Math.round(Math.cos(a1) * 34), top.y + Math.round(Math.sin(a1) * 17)]).fill(i % 2 ? 0xffffff : hex(accent));
      }
      return;
    }
    case "japanese": {
      if (variant === 0) {
        // Đèn đá
        prism(g, { x: gx - 0.18, y: gy - 0.18, w: 0.36, h: 0.36 }, 0, 8, 0xa8a29e, 0x78716c);
        prism(g, { x: gx - 0.06, y: gy - 0.06, w: 0.12, h: 0.12 }, 8, 26, 0xa8a29e, 0x78716c);
        prism(g, { x: gx - 0.15, y: gy - 0.15, w: 0.3, h: 0.3 }, 26, 38, 0xfef9c3, 0xd6d3d1);
        prism(g, { x: gx - 0.24, y: gy - 0.24, w: 0.48, h: 0.48 }, 38, 44, 0x78716c, 0x57534e);
      } else {
        // Bụi tre
        for (let i = 0; i < 5; i++) {
          const p = P(gx + (i - 2) * 0.12, gy + ((i * 7) % 3) * 0.08);
          g.moveTo(p.x, p.y).lineTo(p.x + (i - 2), p.y - 60 - i * 6).stroke({ width: 3, color: i % 2 ? 0x65a30d : 0x4d7c0f });
          g.ellipse(p.x + (i - 2) + 6, p.y - 54 - i * 6, 7, 2.5).fill(0x84cc16);
        }
      }
      return;
    }
    case "european": {
      if (variant === 0) {
        // Đèn đường
        ellipseAt(g, gx, gy, 0, 7, 3.5, 0x1f2937);
        g.moveTo(c.x, c.y).lineTo(c.x, c.y - 84).stroke({ width: 3, color: 0x1f2937 });
        g.circle(c.x, c.y - 88, 22).fill({ color: 0xfde68a, alpha: 0.18 });
        g.poly([c.x - 7, c.y - 82, c.x + 7, c.y - 82, c.x + 5, c.y - 96, c.x - 5, c.y - 96]).fill(0xfef3c7).stroke({ width: 1.5, color: 0x1f2937 });
        g.poly([c.x - 8, c.y - 96, c.x + 8, c.y - 96, c.x, c.y - 103]).fill(0x1f2937);
      } else {
        // Hộp hoa
        prism(g, { x: gx - 0.4, y: gy - 0.14, w: 0.8, h: 0.28 }, 0, 12, 0x166534, hex(accent));
        for (let i = 0; i < 6; i++) {
          const p = P(gx - 0.32 + i * 0.13, gy, 15);
          g.circle(p.x, p.y, 3.4).fill([0xf43f5e, 0xfde047, 0xffffff][i % 3]);
        }
      }
      return;
    }
  }
}

/* ───────── Nhân vật (xem characterRenderer.ts) ───────── */


/* ───────── Renderer ───────── */

interface ItemSprites {
  item: PlacedItem;
  def: FurnitureDef;
  pieces: { piece: Piece; base: Graphics; dyn: Graphics }[];
}

export class GameRenderer {
  private app: Application;
  private cb: RendererCallbacks;
  private world = new Container();
  private ground = new Graphics();
  /** Bóng tiếp đất dưới đồ đạc (ambient occlusion giả) */
  private contact = new Graphics();
  /** Nắng xiên ấm phủ cả quán, alpha 0.06 */
  private sun = new Graphics();
  /** Hạt hiệu ứng vẽ lại mỗi khung hình */
  private fx = new Graphics();
  /** Quầng VIP và chuột (vẽ lại mỗi khung hình, nằm trên sàn dưới hiệu ứng) */
  private critters = new Graphics();
  /** Vòng sáng dưới đồ đang chọn ở chế độ trang trí */
  private selGlow = new Graphics();
  private emitters: Emitter[] = [];
  private stoveEmitters: Emitter[] = [];
  private walls = new Graphics();
  private grid = new Graphics();
  private objects = new Container();
  private overlay = new Container();
  private items = new Map<string, ItemSprites>();
  private chairDir = new Map<string, Cell>();
  private extras: Container[] = [];
  private ghost = new Graphics();
  private agents = new Map<string, Chibi>();
  private bubbles = new Map<string, Container>();
  private floats = new Map<number, Container>();
  private pileLabels: Text[] = [];
  private sim: Simulation | null = null;
  private clock: () => number = () => Date.now();
  private scene: SceneSpec | null = null;
  private build: BuildOverlay | null = null;
  private hints = false;
  private dynTimer = 0;
  private time = 0;
  private pointers = new Map<number, { x: number; y: number }>();
  private drag: { mode: "pan" | "item"; sx: number; sy: number; wx: number; wy: number; moved: boolean } | null = null;
  private pinch: { d: number; scale: number; mx: number; my: number; wx: number; wy: number } | null = null;
  private padTop = 70;
  private padBottom = 90;
  private disposed = false;

  constructor(app: Application, cb: RendererCallbacks) {
    this.app = app;
    this.cb = cb;
    this.objects.sortableChildren = true;
    this.world.addChild(this.ground, this.walls, this.contact, this.grid, this.selGlow, this.objects, this.sun, this.overlay);
    this.overlay.addChild(this.critters, this.fx);
    this.sun.eventMode = "none";
    preloadDishTextures(Object.keys(RECIPES));
    app.stage.addChild(this.world);
    const cv = app.canvas;
    cv.style.touchAction = "none";
    cv.addEventListener("pointerdown", this.onDown);
    cv.addEventListener("pointermove", this.onMove);
    cv.addEventListener("pointerup", this.onUp);
    cv.addEventListener("pointercancel", this.onUp);
    cv.addEventListener("wheel", this.onWheel, { passive: false });
    app.ticker.add(this.tick);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    const cv = this.app.canvas;
    cv.removeEventListener("pointerdown", this.onDown);
    cv.removeEventListener("pointermove", this.onMove);
    cv.removeEventListener("pointerup", this.onUp);
    cv.removeEventListener("pointercancel", this.onUp);
    cv.removeEventListener("wheel", this.onWheel);
    this.app.ticker.remove(this.tick);
  }

  setPadding(top: number, bottom: number) {
    this.padTop = top;
    this.padBottom = bottom;
  }

  setClock(clock: () => number) {
    this.clock = clock;
  }

  /** Hiện dấu "+" trên bếp trống, nhãn món chín (chỉ ở quán mình) */
  setHints(on: boolean) {
    this.hints = on;
  }

  setSim(sim: Simulation | null) {
    this.sim = sim;
    for (const a of this.agents.values()) a.root.destroy({ children: true });
    this.agents.clear();
    for (const b of this.bubbles.values()) b.destroy({ children: true });
    this.bubbles.clear();
    for (const f of this.floats.values()) f.destroy({ children: true });
    this.floats.clear();
    this.redrawDynamic();
  }

  setBuild(build: BuildOverlay | null) {
    this.build = build;
    this.drawBuild();
  }

  /* ───────── Cảnh tĩnh ───────── */

  setScene(spec: SceneSpec, refit = false) {
    const sizeChanged = !this.scene || this.scene.gridSize !== spec.gridSize;
    this.scene = spec;
    const n = spec.gridSize;
    const floor = themeDef(spec.floorTheme);
    const wall = themeDef(spec.wallTheme);
    this.drawGround(n, floor, spec.litter);
    this.drawWalls(n, wall);

    for (const it of this.items.values()) for (const p of it.pieces) {
      p.base.destroy();
      p.dyn.destroy();
    }
    this.items.clear();
    for (const e of this.extras) e.destroy({ children: true });
    this.extras = [];
    this.chairDir.clear();
    for (const s of seatsOf(spec.layout)) this.chairDir.set(s.chairUid, s.dir);
    this.contact.clear();
    this.emitters = [];

    for (const item of spec.layout) {
      const def = FURNITURE[item.itemId];
      if (!def) continue;
      const sprites: ItemSprites = { item, def, pieces: [] };
      if (def.mount === "wall") {
        const g = new Graphics();
        drawPainting(g, def, item);
        g.zIndex = -1000 + item.gx + item.gy;
        this.objects.addChild(g);
        const dyn = new Graphics();
        sprites.pieces.push({ piece: piecesOf(item, def)[0], base: g, dyn });
      } else {
        for (const pc of piecesOf(item, def)) {
          const base = new Graphics();
          const dyn = new Graphics();
          this.contactShadow(def, pc);
          this.drawPiece(base, item, def, pc);
          const z = zOf(pc.cell.gx + pc.cell.gy, def.kind === "door" ? -4 : 0);
          base.zIndex = z;
          dyn.zIndex = z + 1;
          this.objects.addChild(base, dyn);
          sprites.pieces.push({ piece: pc, base, dyn });
        }
      }
      this.items.set(item.uid, sprites);
      this.addEmitters(item, def);
    }
    this.drawFrontWalls(n, spec.layout, wall);
    this.drawStreet(n, spec.layout, wall);
    this.drawSign(n, spec, wall);
    this.drawSun(n);
    this.objects.addChild(this.ghost);
    this.ghost.zIndex = 100000;
    this.redrawDynamic();
    this.drawBuild();
    if (refit || sizeChanged) this.fit();
  }

  /** Bóng mềm dưới chân đồ: vệt đậm sát đáy + quầng nhạt lệch về phải (nắng từ trái) */
  private contactShadow(def: FurnitureDef, pc: Piece) {
    if (def.kind === "door" || def.style === "mat" || def.style === "stage_vip") return;
    const g = this.contact;
    const ins = def.kind === "chair" ? 0.2 : def.style === "lamp" || def.style === "lantern" ? 0.3 : 0.06;
    const b = pc.box(ins);
    rhombus(g, { x: b.x + 0.05, y: b.y + 0.05, w: b.w, h: b.h }, 0, OUTLINE, 0.1);
    rhombus(g, { x: b.x - 0.03, y: b.y - 0.03, w: b.w + 0.06, h: b.h + 0.06 }, 0, OUTLINE, 0.08);
    rhombus(g, b, 0, OUTLINE, 0.1);
  }

  /** Nguồn hạt cố định theo đồ: đèn lồng/đèn cây phát sáng, bể cá sủi bọt, máy hát bay nốt nhạc, nến bàn VIP */
  private addEmitters(item: PlacedItem, def: FurnitureDef) {
    const { w, h } = footprint(def, item.rot);
    const c = { x: item.gx + w / 2, y: item.gy + h / 2 };
    const seed = item.gx * 7 + item.gy * 13;
    const at = (z: number, dx = 0) => {
      const p = P(c.x, c.y, z);
      return { x: p.x + dx, y: p.y };
    };
    switch (def.style) {
      case "lantern":
        this.emitters.push({ kind: "glow", ...at(52, 10), seed, color: hex(def.colors.accent) });
        this.emitters[this.emitters.length - 1].y += 14;
        break;
      case "lamp":
        this.emitters.push({ kind: "glow", ...at(46), seed, color: 0xfde68a });
        break;
      case "aquarium":
        this.emitters.push({ kind: "bubbles", ...at(20), seed, color: 0xe0f2fe });
        break;
      case "jukebox":
        this.emitters.push({ kind: "notes", ...at(50), seed, color: hex(def.colors.accent) });
        break;
      case "table_long":
        if (def.id === "table_vip") this.emitters.push({ kind: "candle", ...at(35), seed, color: 0xfde68a });
        break;
      case "trophy":
        this.emitters.push({ kind: "sparkle", ...at(40), seed, color: 0xfde68a });
        break;
      case "fountain":
        this.emitters.push({ kind: "spray", ...at(48), seed, color: 0xe0f2fe });
        break;
      case "peach_tree":
        this.emitters.push({ kind: "petals", ...at(56), seed, color: hex(def.colors.top) });
        break;
      case "stage_vip":
        this.emitters.push({ kind: "notes", ...at(30), seed, color: hex(def.colors.accent) });
        break;
    }
  }

  /** Nắng chiều xiên qua cửa sổ tường trái: vài vệt sáng ấm, alpha 0.06 */
  private drawSun(n: number) {
    const g = this.sun;
    g.clear();
    for (let k = 0; k < 3; k++) {
      const y0 = n / 2 - 1 + k * 0.7;
      const a = P(0, y0, 70);
      const b = P(0, y0 + 0.45, 70);
      const c = P(n * 0.8, y0 + 0.45 + n * 0.35, 0);
      const d = P(n * 0.8, y0 + n * 0.35, 0);
      g.poly(flat(a, b, c, d)).fill({ color: 0xfff1c1, alpha: 0.06 });
    }
    g.rect(P(0, n).x - 40, P(0, 0).y - WALL_H - 60, P(n, 0).x - P(0, n).x + 80, P(n, n).y - P(0, 0).y + WALL_H + 140).fill({ color: 0xffd8a8, alpha: 0.06 });
  }

  /** Điểm neo màn hình (trong canvas) phía trên đồ đang chọn, cho thanh công cụ nổi */
  selectedAnchor(): { x: number; y: number } | null {
    const sel = this.build?.selectedUid ? this.items.get(this.build.selectedUid) : null;
    if (!sel) return null;
    const { def, item } = sel;
    const { w, h } = footprint(def, item.rot);
    const p = def.mount === "wall" ? (item.gy === 0 ? P(item.gx + 0.5, 0, 90) : P(0, item.gy + 0.5, 90)) : P(item.gx + w / 2, item.gy + h / 2, HEIGHT[def.style] + 18);
    const s = this.world.scale.x;
    return { x: this.world.x + p.x * s, y: this.world.y + p.y * s };
  }

  private drawPiece(g: Graphics, item: PlacedItem, def: FurnitureDef, pc: Piece) {
    switch (def.style) {
      case "stove":
      case "stove_pro":
        return drawStove(g, def, pc);
      case "counter":
        return drawCounter(g, def, pc);
      case "table_square":
      case "table_round":
      case "table_long":
        return drawTable(g, def, pc);
      case "chair":
      case "chair_cushion":
      case "chair_vip": {
        const fallback: Cell[] = [
          { gx: 0, gy: -1 },
          { gx: 1, gy: 0 },
          { gx: 0, gy: 1 },
          { gx: -1, gy: 0 },
        ];
        return drawChair(g, def, pc, this.chairDir.get(item.uid) ?? fallback[item.rot]);
      }
      case "trash":
        return drawTrash(g, def, pc);
      case "plant":
        return drawPlant(g, def, pc);
      case "lamp":
        return drawLamp(g, def, pc);
      case "door":
        return drawDoor(g, def, pc);
      case "painting":
        return drawPainting(g, def, item);
      case "toilet":
        return drawToilet(g, def, pc);
      case "lounge":
        return drawLounge(g, def, pc);
      case "mat":
        return drawMat(g, def, pc);
      case "jukebox":
        return drawJukebox(g, def, pc);
      case "lantern":
        return drawLantern(g, def, pc);
      case "aquarium":
        return drawAquarium(g, def, pc);
      case "trophy":
        return drawTrophy(g, def, pc);
      case "fountain": {
        const { w, h } = footprint(def, item.rot);
        return drawFountain(g, def, pc, { x: item.gx + w / 2, y: item.gy + h / 2 });
      }
      case "peach_tree":
        return drawPeachTree(g, def, pc);
      case "stage_vip":
        return drawStageVip(g, def, pc);
    }
  }

  /** Tiểu cảnh vỉa hè theo chủ đề tường: bên phải trên bãi cỏ và hai đầu vỉa hè */
  private drawStreet(n: number, layout: readonly PlacedItem[], wall: ThemeDef) {
    const door = layout.find((i) => FURNITURE[i.itemId]?.kind === "door");
    const spots: [number, number, number][] = [
      [n + 1.6, n - 0.9, 0],
      [n + 3.6, n - 2.2, 1],
      [-2.5, n + 1.05, 1],
      [n + 2.5, n + 1.05, 0],
    ];
    spots.forEach(([gx, gy, v]) => {
      const g = new Graphics();
      drawStreetProp(g, wall.street.style, wall.street.accent, gx, gy, v);
      g.zIndex = zOf(gx + gy, 3);
      this.objects.addChild(g);
      this.extras.push(g);
    });
    // Đèn đường + chậu hoa chung cho mọi chủ đề
    const lamp = new Graphics();
    drawStreetLamp(lamp, -1.4, n + 1.15);
    lamp.zIndex = zOf(-1.4 + n + 1.15, 3);
    this.objects.addChild(lamp);
    this.extras.push(lamp);
    const lp = P(-1.4, n + 1.15, 86);
    this.emitters.push({ kind: "glow", x: lp.x, y: lp.y, seed: 3, color: 0xfde68a });
    if (!door) return;
    for (const gx of [door.gx - 0.45, door.gx + 1.45]) {
      const pot = new Graphics();
      drawPlanter(pot, gx, n + 0.32, hex(wall.street.accent));
      pot.zIndex = zOf(gx + n + 0.32, 4);
      this.objects.addChild(pot);
      this.extras.push(pot);
    }
    // Mái hiên trên cửa theo chủ đề
    const g = new Graphics();
    const x0 = door.gx;
    const y = n;
    const accent = hex(wall.street.accent);
    switch (wall.street.style) {
      case "japanese": {
        // Rèm noren ba vạt, đầu rèm có thanh gỗ
        const r0 = P(x0 - 0.05, y, 76);
        const r1 = P(x0 + 1.05, y, 76);
        g.moveTo(r0.x, r0.y).lineTo(r1.x, r1.y).stroke({ width: 3, color: 0x78350f });
        for (let k = 0; k < 3; k++) {
          const p0 = P(x0 + k / 3 + 0.02, y, 74);
          const p1 = P(x0 + (k + 1) / 3 - 0.02, y, 74);
          g.poly(flat(p0, p1, { x: p1.x, y: p1.y + 24 }, { x: p0.x, y: p0.y + 24 })).fill(accent).stroke({ width: 1, color: OUTLINE, alpha: 0.45 });
          g.circle((p0.x + p1.x) / 2, (p0.y + p1.y) / 2 + 10, 3).fill({ color: 0xffffff, alpha: 0.8 });
        }
        break;
      }
      default: {
        // Mái hiên sọc dốc ra vỉa hè, mép lượn sóng
        const L = x0 - 0.35;
        const R = x0 + 1.35;
        const stripes = 7;
        for (let k = 0; k < stripes; k++) {
          const u0 = L + ((R - L) * k) / stripes;
          const u1 = L + ((R - L) * (k + 1)) / stripes;
          const col = k % 2 ? 0xffffff : accent;
          g.poly(flat(P(u0, y - 0.05, 82), P(u1, y - 0.05, 82), P(u1, y + 0.55, 64), P(u0, y + 0.55, 64))).fill(col).stroke({ width: 1, color: OUTLINE, alpha: 0.35 });
          const m = P((u0 + u1) / 2, y + 0.55, 64);
          const e0 = P(u0, y + 0.55, 64);
          const e1 = P(u1, y + 0.55, 64);
          g.moveTo(e0.x, e0.y).quadraticCurveTo(m.x, m.y + 10, e1.x, e1.y).lineTo(e0.x, e0.y).fill(col).stroke({ width: 1, color: OUTLINE, alpha: 0.35 });
        }
        // Bóng mái hiên trên vỉa hè
        g.poly(flat(P(L, y + 0.05, 0), P(R, y + 0.05, 0), P(R, y + 0.6, 0), P(L, y + 0.6, 0))).fill({ color: OUTLINE, alpha: 0.08 });
      }
    }
    g.zIndex = zOf(door.gx + n, 8);
    this.objects.addChild(g);
    this.extras.push(g);
  }

  /** Biển gỗ tên quán viền vàng + sao vàng, dựng trên mép tường phải */
  private drawSign(n: number, spec: SceneSpec, wall: ThemeDef) {
    const box = new Container();
    const g = new Graphics();
    const t0 = Math.max(0.5, n / 2 - 2.6);
    const t1 = Math.min(n - 0.5, n / 2 + 2.6);
    const pt = (t: number, z: number) => P(t, 0, z);
    for (const t of [t0 + 0.4, t1 - 0.4]) {
      const a = pt(t, WALL_H);
      const b = pt(t, WALL_H + 10);
      g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 4, color: 0x44403c });
    }
    const quad = (z0: number, z1: number, i0 = 0) => flat(pt(t0 + i0, z1), pt(t1 - i0, z1), pt(t1 - i0, z0), pt(t0 + i0, z0));
    // Độ dày tấm gỗ
    g.poly(flat(pt(t0, WALL_H + 50), pt(t1, WALL_H + 50), P(t1, -0.12, WALL_H + 50), P(t0, -0.12, WALL_H + 50))).fill(0x7c4a1e);
    g.poly(quad(WALL_H + 6, WALL_H + 50)).fill(0x9a5b2a);
    // Ván gỗ
    for (let k = 1; k < 4; k++) {
      const z = WALL_H + 6 + k * 11;
      const a = pt(t0, z);
      const b = pt(t1, z);
      g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 1, color: 0x5b3412, alpha: 0.6 });
    }
    for (let k = 0; k < 6; k++) {
      const u = t0 + ((t1 - t0) * (k + 0.3)) / 6;
      const a = pt(u, WALL_H + 9 + (k % 3) * 11);
      g.ellipse(a.x, a.y - 3, 4, 1.2).fill({ color: 0x5b3412, alpha: 0.35 });
    }
    // Màu chủ đề trong khung
    g.poly(quad(WALL_H + 10, WALL_H + 46, 0.12)).fill({ color: hex(wall.street.sign), alpha: 0.35 });
    // Viền vàng hai lớp + đinh tán
    g.poly(quad(WALL_H + 6, WALL_H + 50)).stroke({ width: 4, color: 0xfacc15 });
    g.poly(quad(WALL_H + 6, WALL_H + 50)).stroke({ width: 1.2, color: 0xb45309 });
    g.poly(quad(WALL_H + 10, WALL_H + 46, 0.12)).stroke({ width: 1, color: 0xfde68a, alpha: 0.8 });
    for (const [t, z] of [
      [t0 + 0.06, WALL_H + 46.5],
      [t1 - 0.06, WALL_H + 46.5],
      [t0 + 0.06, WALL_H + 9.5],
      [t1 - 0.06, WALL_H + 9.5],
    ]) {
      const p = pt(t, z);
      g.circle(p.x, p.y, 2).fill(0xfde047).stroke({ width: 0.8, color: 0x92400e });
    }
    box.addChild(g);
    const skew = Math.atan2(16, 32);
    const mid = pt((t0 + t1) / 2, WALL_H + 35);
    const name = new Text({ text: spec.name, style: textStyle(17, "#fff7e0", "#4a2a0c", 4) });
    name.anchor.set(0.5);
    const maxW = (t1 - t0) * 32 * 0.86;
    if (name.width > maxW) name.scale.set(maxW / name.width);
    name.skew.set(0, skew);
    name.position.set(mid.x, mid.y);
    const stars = new Graphics();
    for (let i = 0; i < 5; i++) {
      const p = pt((t0 + t1) / 2 + (i - 2) * 0.42, WALL_H + 17);
      drawStar(stars, p.x, p.y + 0.6, 6, 0x78350f);
      drawStar(stars, p.x, p.y, 5.6, i < spec.stars ? 0xfacc15 : 0x6b4423);
      if (i < spec.stars) stars.circle(p.x - 1.4, p.y - 1.6, 1).fill({ color: 0xffffff, alpha: 0.8 });
    }
    box.addChild(name, stars);
    box.zIndex = -2000;
    this.objects.addChild(box);
    this.extras.push(box);
  }

  private drawGround(n: number, floorTheme: ThemeDef, litter: boolean) {
    const floor = floorTheme.floor;
    const g = this.ground;
    g.clear();
    // Bãi cỏ bên phải và phía trước
    g.poly(flat(P(n, -1), P(n + 7, -1), P(n + 7, n), P(n, n))).fill(0xbbf7d0);
    for (let i = 0; i < 4; i++) {
      const p = P(n + 1.4 + (i % 2) * 2.4, 0.4 + i * ((n - 2.5) / 3));
      g.circle(p.x, p.y - 8, 12).fill(0x86efac);
      g.circle(p.x + 8, p.y - 12, 9).fill(0x4ade80);
    }
    // Vỉa hè
    g.poly(flat(P(-7, n), P(n + 7, n), P(n + 7, n + 1.3), P(-7, n + 1.3))).fill(0xe7e5e4);
    for (let x = -7; x <= n + 7; x++) {
      const a = P(x, n);
      const b = P(x, n + 1.3);
      g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 1, color: 0xd6d3d1 });
    }
    // Lề và lòng đường
    g.poly(flat(P(-7, n + 1.3), P(n + 7, n + 1.3), P(n + 7, n + 1.45), P(-7, n + 1.45))).fill(0xa8a29e);
    g.poly(flat(P(-7, n + 1.45), P(n + 7, n + 1.45), P(n + 7, n + 4.2), P(-7, n + 4.2))).fill(0x57534e);
    for (let x = -7; x < n + 7; x += 1.4) {
      const a = P(x, n + 2.8);
      const b = P(x + 0.7, n + 2.8);
      g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 3, color: 0xfde68a });
    }
    // Rác trên vỉa hè (bạn bè quét giúp mỗi ngày)
    if (litter) {
      for (let i = 0; i < 9; i++) {
        const x = -4 + ((i * 37) % 100) / 100 * (n + 8);
        const y = n + 0.2 + ((i * 53) % 100) / 100;
        const p = P(x, y);
        switch (i % 3) {
          case 0:
            g.poly([p.x - 4, p.y - 2, p.x + 3, p.y - 3, p.x + 5, p.y + 2, p.x - 3, p.y + 3]).fill(0xf5f5f4).stroke({ width: 1, color: 0xa8a29e });
            break;
          case 1:
            g.ellipse(p.x, p.y, 3, 5).fill(0x0ea5e9);
            g.rect(p.x - 1, p.y - 7, 2, 2).fill(0xffffff);
            break;
          default:
            g.ellipse(p.x, p.y, 5, 2).fill(0x84cc16);
            g.ellipse(p.x + 3, p.y - 1, 3, 1.5).fill(0xa16207);
        }
      }
    }
    // Sàn quán
    const { a, b, line } = floor;
    for (let x = 0; x < n; x++)
      for (let y = 0; y < n; y++) {
        const cell = { x, y, w: 1, h: 1 };
        switch (floor.pattern) {
          case "checker":
            rhombus(g, cell, 0, (x + y) % 2 ? a : b);
            break;
          case "tile":
            rhombus(g, cell, 0, (x * 7 + y * 3) % 5 === 0 ? b : a);
            g.poly(flat(P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1))).stroke({ width: 1, color: hex(line), alpha: 0.7 });
            break;
          case "diamond":
            rhombus(g, cell, 0, a);
            rhombus(g, { x: x + 0.25, y: y + 0.25, w: 0.5, h: 0.5 }, 0, b);
            break;
          case "tatami": {
            rhombus(g, cell, 0, (x + y) % 2 ? a : b);
            // Viền chiếu
            if ((x + y) % 2) {
              const s0 = P(x, y + 0.5);
              const s1 = P(x + 1, y + 0.5);
              g.moveTo(s0.x, s0.y).lineTo(s1.x, s1.y).stroke({ width: 1, color: hex(line), alpha: 0.5 });
            } else {
              const s0 = P(x + 0.5, y);
              const s1 = P(x + 0.5, y + 1);
              g.moveTo(s0.x, s0.y).lineTo(s1.x, s1.y).stroke({ width: 1, color: hex(line), alpha: 0.5 });
            }
            g.poly(flat(P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1))).stroke({ width: 1.5, color: 0x3f6212, alpha: 0.6 });
            break;
          }
          case "plank": {
            rhombus(g, cell, 0, y % 2 ? a : b);
            const s0 = P(x + ((y * 3) % 4) / 4, y);
            const s1 = P(x + ((y * 3) % 4) / 4, y + 1);
            g.moveTo(s0.x, s0.y).lineTo(s1.x, s1.y).stroke({ width: 1, color: hex(line), alpha: 0.6 });
            break;
          }
        }
      }
    // Bóng góc tường: tối dần ở chỗ tường gặp sàn
    for (let k = 1; k <= 5; k++) {
      const d = 0.07 * k;
      rhombus(g, { x: 0, y: 0, w: n, h: d }, 0, OUTLINE, 0.045);
      rhombus(g, { x: 0, y: 0, w: d, h: n }, 0, OUTLINE, 0.045);
    }
    g.poly(flat(P(0, 0), P(n, 0), P(n, n), P(0, n))).stroke({ width: 2, color: hex(line) });
  }

  private drawWalls(n: number, theme: ThemeDef) {
    const g = this.walls;
    g.clear();
    const wall = theme.wall;
    const { a, b, line } = wall;
    const face = (side: "left" | "right", t0: number, t1: number, z0: number, z1: number, color: string | number, alpha = 1) => {
      const pt = (t: number, z: number) => (side === "right" ? P(t, 0, z) : P(0, t, z));
      g.poly(flat(pt(t0, z0), pt(t1, z0), pt(t1, z1), pt(t0, z1))).fill({ color: side === "left" ? shade(color, 0.9) : color, alpha });
    };
    for (const side of ["left", "right"] as const) {
      const pt = (t: number, z: number) => (side === "right" ? P(t, 0, z) : P(0, t, z));
      const line2 = (t0: number, z0: number, t1: number, z1: number, w = 1, color: string | number = line, alpha = 0.6) => {
        const p0 = pt(t0, z0);
        const p1 = pt(t1, z1);
        g.moveTo(p0.x, p0.y).lineTo(p1.x, p1.y).stroke({ width: w, color: typeof color === "string" ? hex(color) : color, alpha });
      };
      face(side, 0, n, 0, WALL_H, a);
      switch (wall.pattern) {
        case "brick":
          for (let r = 1; r * 12 < WALL_H; r++) {
            line2(0, r * 12, n, r * 12);
            for (let t = (r % 2) * 0.25; t < n; t += 0.5) line2(t, (r - 1) * 12, t, r * 12, 1, line, 0.45);
          }
          break;
        case "stripe":
          for (let k = 0; k < n * 2; k++) if (k % 2) face(side, k / 2, (k + 1) / 2, 0, WALL_H, b);
          break;
        case "plain":
          face(side, 0, n, WALL_H - 10, WALL_H, b);
          break;
        case "panel":
          face(side, 0, n, 0, 42, b);
          line2(0, 42, n, 42, 3, line, 1);
          for (let t = 0.5; t < n; t += 1) line2(t, 4, t, 38, 1, line, 0.5);
          break;
        case "shoji":
          // Khung gỗ đậm + lưới giấy
          face(side, 0, n, 0, 20, b);
          for (let t = 0; t <= n; t += 1) line2(t, 20, t, WALL_H, 3, b, 1);
          for (let t = 0.5; t < n; t += 1) line2(t, 20, t, WALL_H, 1, line, 0.5);
          for (let z = 40; z < WALL_H; z += 20) line2(0, z, n, z, 1, line, 0.5);
          line2(0, 20, n, 20, 3, b, 1);
          break;
      }
      // Chân tường và mép trên
      face(side, 0, n, 0, 6, shade(line, 0.8));
      line2(0, WALL_H, n, WALL_H, 4, shade(line, 0.85), 1);
    }
    // Cửa sổ ở tường trái
    const mid = n / 2;
    const w0 = P(0, mid - 0.9, 82);
    const w1 = P(0, mid + 0.9, 82);
    const w2 = P(0, mid + 0.9, 40);
    const w3 = P(0, mid - 0.9, 40);
    g.poly(flat(w0, w1, w2, w3)).fill(0xffffff);
    const i0 = P(0, mid - 0.8, 78);
    const i1 = P(0, mid + 0.8, 78);
    const i2 = P(0, mid + 0.8, 44);
    const i3 = P(0, mid - 0.8, 44);
    g.poly(flat(i0, i1, i2, i3)).fill(0xbae6fd);
    g.poly(flat(P(0, mid - 0.8, 60), P(0, mid - 0.1, 78), P(0, mid + 0.2, 78), P(0, mid - 0.8, 50))).fill({ color: 0xffffff, alpha: 0.45 });
    const m0 = P(0, mid, 78);
    const m1 = P(0, mid, 44);
    g.moveTo(m0.x, m0.y).lineTo(m1.x, m1.y).stroke({ width: 2, color: 0xffffff });
  }

  /** Tường thấp mặt tiền (cạnh gy = n) và bên phải (cạnh gx = n), chừa chỗ cửa */
  private drawFrontWalls(n: number, layout: readonly PlacedItem[], wall: ThemeDef) {
    const doorX = new Set(layout.filter((i) => FURNITURE[i.itemId]?.kind === "door").map((i) => i.gx));
    for (let x = 0; x < n; x++) {
      if (doorX.has(x)) continue;
      const g = new Graphics();
      prism(g, { x, y: n - 0.08, w: 1, h: 0.08 }, 0, 14, wall.wall.b, wall.wall.line);
      g.zIndex = zOf(x + n - 1, 9);
      this.objects.addChild(g);
      this.extras.push(g);
    }
    for (let y = 0; y < n; y++) {
      const g = new Graphics();
      prism(g, { x: n - 0.08, y, w: 0.08, h: 1 }, 0, 14, wall.wall.b, wall.wall.line);
      g.zIndex = zOf(n - 1 + y, 9);
      this.objects.addChild(g);
      this.extras.push(g);
    }
  }

  /* ───────── Phần động: bếp, quầy, bàn ───────── */

  private redrawDynamic() {
    const now = this.clock();
    const sim = this.sim;
    const piles = sim ? sim.pileList() : [];
    let pileIdx = 0;
    let labelIdx = 0;
    const plates = new Map<number, { recipeId: string | null; dirty: boolean }>();
    this.stoveEmitters = [];
    if (sim) for (const p of sim.tablePlates()) plates.set(cellKey(p.cell.gx, p.cell.gy), p);

    for (const it of this.items.values()) {
      const { def, item } = it;
      for (const { dyn } of it.pieces) dyn.clear();
      if (def.kind === "stove") {
        const { dyn, piece } = it.pieces[0];
        const b = piece.box(0.08);
        const c = { x: b.x + b.w * 0.32, y: b.y + b.h * 0.5 };
        const slot = sim?.stoveSlots.get(item.uid);
        if (slot) {
          const ready = slot.status === "READY" || slot.finishAt <= now;
          const r = RECIPES[slot.recipeId];
          if (!ready) {
            const sp = P(c.x, c.y, 44);
            this.stoveEmitters.push({ kind: "smoke", x: sp.x, y: sp.y, seed: item.gx * 5 + item.gy, color: 0xffffff });
            for (let i = 0; i < 3; i++) {
              const f = P(c.x + (i - 1) * 0.08, c.y, 30);
              const h = 6 + Math.random() * 6;
              dyn.poly([f.x - 3, f.y, f.x + 3, f.y, f.x, f.y - h]).fill(i === 1 ? 0xfacc15 : 0xf97316);
            }
          }
          const pot = P(c.x, c.y, 32);
          dyn.ellipse(pot.x, pot.y, 9, 4).fill(0x57534e);
          dyn.roundRect(pot.x - 9, pot.y - 10, 18, 10, 3).fill(0x78716c);
          dyn.ellipse(pot.x, pot.y - 10, 9, 3.5).fill(r ? hex(r.color) : 0xa8a29e);
          if (ready) {
            for (let i = 0; i < 3; i++) {
              const t = (this.time * 0.8 + i / 3) % 1;
              dyn.circle(pot.x - 4 + i * 4, pot.y - 16 - t * 14, 3 + t * 3).fill({ color: 0xffffff, alpha: 0.7 * (1 - t) });
            }
            if (this.hints) {
              const bp = P(c.x + 0.25, c.y - 0.25, 64);
              dyn.circle(bp.x, bp.y, 9).fill(0x16a34a).stroke({ width: 2, color: 0xffffff });
              dyn.moveTo(bp.x - 4, bp.y).lineTo(bp.x - 1, bp.y + 3).lineTo(bp.x + 4, bp.y - 3).stroke({ width: 2, color: 0xffffff });
            }
          } else {
            const total = Math.max(1, slot.finishAt - slot.startedAt);
            const prog = Math.min(1, Math.max(0, (now - slot.startedAt) / total));
            const bp = P(c.x + 0.2, c.y - 0.2, 62);
            dyn.roundRect(bp.x - 20, bp.y - 4, 40, 8, 4).fill({ color: 0x1c1917, alpha: 0.6 });
            dyn.roundRect(bp.x - 19, bp.y - 3, 38 * prog, 6, 3).fill(0xf59e0b);
          }
          if (slot.queuedRecipeId) {
            // Món xếp hàng nấu tiếp: đĩa nhỏ trong vòng trắng
            const q = P(c.x + 0.62, c.y - 0.1, 50);
            dyn.circle(q.x, q.y, 9).fill(0xffffff).stroke({ width: 1.5, color: 0x0d9488 });
            drawDish(dyn, q.x, q.y + 1, RECIPES[slot.queuedRecipeId], 0.55);
            dyn.circle(q.x + 7, q.y - 7, 3.6).fill(0x0d9488);
            dyn.moveTo(q.x + 5.4, q.y - 7).lineTo(q.x + 8.6, q.y - 7).moveTo(q.x + 7, q.y - 8.6).lineTo(q.x + 7, q.y - 5.4).stroke({ width: 1.2, color: 0xffffff });
          }
        } else if (this.hints && sim && !sim.readOnly) {
          const bp = P(c.x + 0.2, c.y - 0.2, 56);
          const pulse = 1 + Math.sin(this.time * 4) * 0.08;
          dyn.circle(bp.x, bp.y, 9 * pulse).fill(0xffffff).stroke({ width: 2, color: 0xf43f5e });
          dyn.moveTo(bp.x - 4, bp.y).lineTo(bp.x + 4, bp.y).moveTo(bp.x, bp.y - 4).lineTo(bp.x, bp.y + 4).stroke({ width: 2.5, color: 0xf43f5e });
        }
      } else if (def.kind === "counter") {
        const cap = def.capacity ?? 1;
        const { w, h } = footprint(def, item.rot);
        for (let k = 0; k < cap && pileIdx < piles.length; k++, pileIdx++) {
          const pile = piles[pileIdx];
          const t = (k + 0.5) / cap;
          const pos = w >= h ? { x: item.gx + w * t, y: item.gy + h / 2 } : { x: item.gx + w / 2, y: item.gy + h * t };
          const cell = { gx: Math.floor(pos.x), gy: Math.floor(pos.y) };
          const target = it.pieces.find((p) => p.piece.cell.gx === cell.gx && p.piece.cell.gy === cell.gy) ?? it.pieces[0];
          const base = P(pos.x, pos.y, 26);
          const stack = Math.min(4, Math.ceil(pile.left / 5));
          for (let s = 0; s < stack; s++) target.dyn.ellipse(base.x, base.y + 2 - s * 3, 10, 4.6).fill(0xffffff).stroke({ width: 1, color: 0xd6d3d1 });
          drawDish(target.dyn, base.x, base.y - stack * 3 + 1, RECIPES[pile.recipeId], 0.9);
          const label = this.pileLabel(labelIdx++);
          label.text = `${pile.left}`;
          label.position.set(base.x + 11, base.y - 18);
          label.visible = true;
          if (pile.left <= 2 && !sim?.readOnly) {
            // Sắp hết món: chấm than đỏ nhấp nháy
            const ex = { x: base.x - 13, y: base.y - 24 - Math.abs(Math.sin(this.time * 5)) * 3 };
            target.dyn.circle(ex.x, ex.y, 6.5).fill(0xef4444).stroke({ width: 1.5, color: 0xffffff });
            target.dyn.roundRect(ex.x - 1.1, ex.y - 4, 2.2, 5, 1).fill(0xffffff);
            target.dyn.circle(ex.x, ex.y + 3, 1.1).fill(0xffffff);
          }
        }
      } else if (def.kind === "table") {
        for (const { dyn, piece } of it.pieces) {
          const p = plates.get(cellKey(piece.cell.gx, piece.cell.gy));
          if (!p) continue;
          const z = def.style === "table_round" ? 22 : 25;
          const s = P(piece.cell.gx + 0.5, piece.cell.gy + 0.5, z);
          if (p.dirty) drawDirtyPlate(dyn, s.x, s.y - 2);
          else drawDish(dyn, s.x, s.y - 3, p.recipeId ? RECIPES[p.recipeId] : undefined);
        }
      } else if (def.style === "aquarium") {
        for (const { dyn, piece } of it.pieces) drawFish(dyn, def, piece, this.time);
      }
    }
    for (let i = labelIdx; i < this.pileLabels.length; i++) this.pileLabels[i].visible = false;
  }

  private pileLabel(i: number) {
    let t = this.pileLabels[i];
    if (!t) {
      t = new Text({ text: "", style: textStyle(11, "#78350f", "#ffffff", 3) });
      this.overlay.addChild(t);
      this.pileLabels[i] = t;
    }
    return t;
  }

  /* ───────── Chế độ trang trí ───────── */

  private drawBuild() {
    const g = this.grid;
    g.clear();
    this.ghost.clear();
    const scene = this.scene;
    const build = this.build;
    if (!scene || !build) return;
    const n = scene.gridSize;
    for (let i = 0; i <= n; i++) {
      const a = P(i, 0);
      const b = P(i, n);
      const c = P(0, i);
      const d = P(n, i);
      g.moveTo(a.x, a.y).lineTo(b.x, b.y).moveTo(c.x, c.y).lineTo(d.x, d.y).stroke({ width: 1, color: 0x78350f, alpha: 0.25 });
    }
    const sel = build.selectedUid ? scene.layout.find((i) => i.uid === build.selectedUid) : null;
    if (sel) {
      const def = FURNITURE[sel.itemId];
      if (def) for (const c of cellsOf(sel, def)) rhombus(g, { x: c.gx, y: c.gy, w: 1, h: 1 }, 0.5, 0x22c55e, 0.35);
    }
    const gh = build.ghost;
    if (gh) {
      const def = FURNITURE[gh.itemId];
      if (!def) return;
      for (const c of cellsOf(gh, def)) rhombus(g, { x: c.gx, y: c.gy, w: 1, h: 1 }, 0.5, build.ghostValid ? 0x22c55e : 0xef4444, 0.45);
      if (def.mount === "wall") drawPainting(this.ghost, def, gh);
      else for (const pc of piecesOf(gh, def)) this.drawPiece(this.ghost, gh, def, pc);
      this.ghost.alpha = 0.8;
    }
  }

  /* ───────── Vòng lặp vẽ ───────── */

  private tick = (t: { deltaMS: number }) => {
    if (this.disposed) return;
    const dt = t.deltaMS / 1000;
    this.time += dt;
    const sim = this.sim;
    if (sim) {
      sim.update(dt);
      this.syncAgents(sim);
      this.syncFloats(sim);
    }
    this.dynTimer -= dt;
    if (this.dynTimer <= 0) {
      this.dynTimer = 0.15;
      this.redrawDynamic();
    }
    this.drawFx();
    this.animateSelection();
  };

  /** Hạt hiệu ứng không trạng thái, tính từ thời gian: khói cuộn, quầng sáng, bọt nước, nốt nhạc, nến */
  private drawFx() {
    const g = this.fx;
    g.clear();
    const T = this.time;
    this.drawCritters(T);
    for (const e of [...this.emitters, ...this.stoveEmitters]) {
      switch (e.kind) {
        case "smoke":
          for (let i = 0; i < 5; i++) {
            const t = (T * 0.45 + i / 5 + e.seed * 0.13) % 1;
            const x = e.x + Math.sin(t * 7 + i * 1.7 + e.seed) * (3 + t * 7);
            const y = e.y - t * 46;
            g.circle(x, y, 3 + t * 6).fill({ color: 0xffffff, alpha: 0.42 * (1 - t) });
            g.circle(x - 1, y - 1, 1.5 + t * 3).fill({ color: 0xffffff, alpha: 0.3 * (1 - t) });
          }
          break;
        case "glow": {
          const p = 1 + Math.sin(T * 2.2 + e.seed) * 0.08;
          for (const [r, a] of [
            [34, 0.05],
            [24, 0.07],
            [15, 0.1],
          ])
            g.circle(e.x, e.y, r * p).fill({ color: e.color, alpha: a });
          break;
        }
        case "candle": {
          g.roundRect(e.x - 2, e.y - 2, 4, 10, 1.5).fill(0xfffbeb).stroke({ width: 0.8, color: OUTLINE, alpha: 0.5 });
          const f = Math.sin(T * 13 + e.seed) * 0.6;
          g.ellipse(e.x + f * 0.5, e.y - 5, 2 + f * 0.2, 4).fill(0xfbbf24);
          g.ellipse(e.x + f * 0.5, e.y - 4.4, 1, 2.2).fill(0xfff7ed);
          for (const [r, a] of [
            [20, 0.06],
            [11, 0.12],
          ])
            g.circle(e.x, e.y - 4, r * (1 + f * 0.04)).fill({ color: e.color, alpha: a });
          break;
        }
        case "bubbles":
          for (let i = 0; i < 5; i++) {
            const t = (T * 0.35 + i / 5 + e.seed * 0.07) % 1;
            const x = e.x - 10 + ((i * 37 + e.seed) % 20) + Math.sin(t * 9 + i) * 1.5;
            const y = e.y - t * 24;
            g.circle(x, y, 1.2 + t * 1.4).stroke({ width: 1, color: 0xffffff, alpha: 0.85 * (1 - t * 0.6) });
          }
          break;
        case "sparkle":
          for (let i = 0; i < 3; i++) {
            const t = (T * 0.6 + i / 3 + e.seed * 0.09) % 1;
            const a = Math.sin(t * Math.PI);
            const x = e.x + Math.sin(i * 2.4 + e.seed) * 12;
            const y = e.y - 6 + Math.cos(i * 1.7 + e.seed) * 10;
            drawSpark(g, x, y, 2 + a * 3, e.color, a);
          }
          break;
        case "spray":
          for (let i = 0; i < 8; i++) {
            const t = (T * 0.9 + i / 8 + e.seed * 0.05) % 1;
            const dir = ((i % 4) - 1.5) * 9;
            const x = e.x + dir * t;
            const y = e.y - Math.sin(t * Math.PI) * 14 + t * 20;
            g.circle(x, y, 1.6).fill({ color: e.color, alpha: 0.9 * (1 - t * 0.6) });
          }
          break;
        case "petals":
          for (let i = 0; i < 4; i++) {
            const t = (T * 0.18 + i / 4 + e.seed * 0.07) % 1;
            const x = e.x - 14 + ((i * 23 + e.seed) % 30) + Math.sin(t * 8 + i) * 5;
            const y = e.y + t * 50;
            const a = t < 0.1 ? t / 0.1 : 1 - t;
            g.ellipse(x, y, 2.2, 1.3).fill({ color: e.color, alpha: a });
          }
          break;
        case "notes":
          for (let i = 0; i < 3; i++) {
            const t = (T * 0.3 + i / 3 + e.seed * 0.11) % 1;
            const x = e.x + Math.sin(t * 6 + i * 2) * 14 + (i - 1) * 6;
            const y = e.y - t * 40;
            const a = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
            const col = [e.color, 0xf472b6, 0x60a5fa][i];
            g.ellipse(x, y, 3, 2.3).fill({ color: col, alpha: a }).stroke({ width: 0.8, color: OUTLINE, alpha: a * 0.6 });
            g.moveTo(x + 2.6, y).lineTo(x + 2.6, y - 9).stroke({ width: 1.4, color: col, alpha: a });
            if (i !== 1) g.moveTo(x + 2.6, y - 9).quadraticCurveTo(x + 6, y - 7, x + 5.4, y - 4).stroke({ width: 1.4, color: col, alpha: a });
          }
          break;
      }
    }
  }

  /** Quầng vàng quanh khách VIP và chuột chạy trong quán */
  private drawCritters(T: number) {
    const g = this.critters;
    g.clear();
    const sim = this.sim;
    if (!sim) return;
    for (const c of sim.customers) {
      if (!c.isVip || c.state === "passing") continue;
      const p = P(c.pos.x, c.pos.y);
      const pulse = 1 + Math.sin(T * 3 + c.id) * 0.08;
      g.ellipse(p.x, p.y, 20 * pulse, 9 * pulse).fill({ color: 0xfacc15, alpha: 0.28 });
      g.ellipse(p.x, p.y, 14 * pulse, 6 * pulse).fill({ color: 0xfde68a, alpha: 0.35 });
      for (let i = 0; i < 3; i++) {
        const t = (T * 0.7 + i / 3 + c.id * 0.13) % 1;
        drawSpark(g, p.x + Math.sin(i * 2.1 + c.id) * 14, p.y - 12 - t * 36, 2.5, 0xfde047, Math.sin(t * Math.PI));
      }
    }
    for (const m of sim.pests) {
      const p = P(m.pos.x, m.pos.y);
      const f = m.facing;
      const bob = Math.abs(Math.sin(m.step * 2)) * 1.2;
      g.ellipse(p.x, p.y + 1, 8, 3).fill({ color: 0x000000, alpha: 0.18 });
      g.moveTo(p.x - f * 6, p.y - 3).quadraticCurveTo(p.x - f * 13, p.y - 2 + Math.sin(T * 12) * 2, p.x - f * 15, p.y - 8).stroke({ width: 1.3, color: 0xf9a8d4 });
      g.ellipse(p.x, p.y - 4 - bob, 7.5, 4.8).fill(0x9ca3af).stroke({ width: 1, color: OUTLINE, alpha: 0.6 });
      g.circle(p.x + f * 6, p.y - 6 - bob, 3.6).fill(0x9ca3af).stroke({ width: 1, color: OUTLINE, alpha: 0.6 });
      g.circle(p.x + f * 4, p.y - 10 - bob, 2.6).fill(0xd1d5db).stroke({ width: 0.8, color: OUTLINE, alpha: 0.5 });
      g.circle(p.x + f * 4, p.y - 10 - bob, 1.3).fill(0xf9a8d4);
      g.circle(p.x + f * 7.4, p.y - 6.6 - bob, 0.9).fill(0x111827);
      g.circle(p.x + f * 9.4, p.y - 5.4 - bob, 1).fill(0xf472b6);
    }
  }

  /** Đồ đang chọn nhấp nhô + vòng sáng dưới đế */
  private animateSelection() {
    const g = this.selGlow;
    g.clear();
    const uid = this.build?.selectedUid;
    for (const it of this.items.values()) {
      const lift = uid === it.item.uid ? -Math.abs(Math.sin(this.time * 3.2)) * 5 - 2 : 0;
      for (const p of it.pieces) {
        if (p.base.y !== lift) p.base.y = lift;
        if (p.dyn.y !== lift) p.dyn.y = lift;
      }
    }
    if (!uid) return;
    const sel = this.items.get(uid);
    if (!sel || sel.def.mount === "wall") return;
    const { w, h } = footprint(sel.def, sel.item.rot);
    const pulse = 0.5 + Math.sin(this.time * 4) * 0.5;
    for (const [d, a] of [
      [0.22, 0.12],
      [0.12, 0.2],
      [0.04, 0.3],
    ])
      rhombus(g, { x: sel.item.gx - d, y: sel.item.gy - d, w: w + d * 2, h: h + d * 2 }, 0.3, 0x5eead4, a * (0.6 + pulse * 0.4));
    g.poly(flat(P(sel.item.gx, sel.item.gy, 0.4), P(sel.item.gx + w, sel.item.gy, 0.4), P(sel.item.gx + w, sel.item.gy + h, 0.4), P(sel.item.gx, sel.item.gy + h, 0.4))).stroke({ width: 2, color: 0xffffff, alpha: 0.7 + pulse * 0.3 });
  }

  private syncAgents(sim: Simulation) {
    const seen = new Set<string>();
    for (const c of sim.customers) {
      const key = `c${c.id}`;
      seen.add(key);
      let a = this.agents.get(key);
      if (!a) {
        a = new Chibi({ role: null, outfit: c.isVip ? { hat: "none", shirt: "vest", color: "#7c2d12" } : { hat: "none", shirt: "tee", color: c.shirt }, pants: c.isVip ? "#1c1917" : c.pants, skin: c.skin, hair: c.hair, seed: `c${c.id}`, vip: c.isVip });
        this.agents.set(key, a);
        this.objects.addChild(a.root);
      }
      const sitting = c.state === "seated" || c.state === "eating";
      const walking = !!c.path.length;
      this.placeAgent(a, c.pos.x, c.pos.y, c.facing, sitting, c.step, walking);
      a.animate(this.time, { walking, sitting, waving: false, stirring: false, sweeping: false, trayUp: false, asleep: false });
      this.customerBubble(key, c, a);
    }
    for (const s of sim.staff) {
      const key = `s${s.id}`;
      seen.add(key);
      let a = this.agents.get(key);
      const base = staffBase(s.id);
      const lookDef: CharacterLook = { role: s.role, outfit: s.outfit, pants: "#3f3a36", skin: base.skin, hair: base.hair, seed: s.id };
      const look = lookKey(lookDef);
      if (a && a.key !== look) {
        a.root.destroy({ children: true });
        a = undefined;
      }
      if (!a) {
        a = new Chibi(lookDef, look);
        this.agents.set(key, a);
        this.objects.addChild(a.root);
      }
      a.root.visible = !s.hidden;
      const walking = !!s.path.length;
      this.placeAgent(a, s.pos.x, s.pos.y, s.facing, false, s.step, walking);
      // Hoạt náo viên nhảy múa vẫy tay, tạp vụ quét chổi, đầu bếp khuấy vá, phục vụ giơ khay khi đi
      const waving = s.task.type === "entertain" && !walking && !s.asleep;
      a.animate(this.time, {
        walking,
        sitting: false,
        waving,
        stirring: s.role === "CHEF" && !walking && !s.asleep && (s.task.type === "collect" || s.task.type === "idle"),
        sweeping: s.role === "CLEANER" && s.task.type === "clean" && !walking,
        trayUp: s.role === "WAITER" && walking && s.carry?.kind === "dish",
        asleep: s.asleep,
      });
      if (waving) a.body.y = -Math.abs(Math.sin(this.time * 4.5)) * 4;
      this.staffCarry(a, s);
      if (s.hidden) this.dropBubble(key);
      else this.staffBubble(key, s, a);
    }
    for (const [key, a] of this.agents)
      if (!seen.has(key)) {
        a.root.destroy({ children: true });
        this.agents.delete(key);
        const b = this.bubbles.get(key);
        if (b) {
          b.destroy({ children: true });
          this.bubbles.delete(key);
        }
      }
  }

  private placeAgent(a: Chibi, x: number, y: number, facing: 1 | -1, sitting: boolean, step: number, walking: boolean) {
    const p = P(x, y);
    a.root.position.set(p.x, p.y);
    a.root.zIndex = zOf(x + y - 1, sitting ? 6 : 5);
    a.body.scale.x = facing;
    const swing = walking ? Math.sin(step) * 2.2 : 0;
    a.legL.visible = a.legR.visible = !sitting;
    a.legL.y = swing;
    a.legR.y = -swing;
    a.body.y = sitting ? -11 : walking ? -Math.abs(Math.sin(step)) * 1.8 : 0;
    a.shadow.visible = !sitting;
  }

  private staffCarry(a: Chibi, s: SimStaff) {
    const c = s.carry;
    const key = !c ? "" : c.kind === "dirty" ? "dirty" : `${c.kind}:${c.recipeId}`;
    a.setCarry(`${s.role}:${key}`, (g) => {
      if (!c) return;
      if (c.kind === "dirty") drawDirtyPlate(g, 9, -17);
      else if (c.kind === "dish") {
        if (s.role === "WAITER") {
          // Khay tròn bạc
          g.ellipse(10, -14, 13, 5).fill(0xcbd5e1).stroke({ width: 1, color: OUTLINE, alpha: 0.5 });
          g.ellipse(10, -15, 11, 4).fill(0xf1f5f9);
        }
        drawDish(g, 10, -18, RECIPES[c.recipeId], 0.85);
      }
      else {
        g.roundRect(3, -24, 16, 10, 3).fill(0x78716c);
        g.ellipse(11, -24, 8, 3).fill(hex(RECIPES[c.recipeId]?.color ?? "#a8a29e"));
      }
    });
  }

  private bubble(key: string, build: (c: Container) => void, rebuildKey: string) {
    let b = this.bubbles.get(key);
    if (b && b.label !== rebuildKey) {
      b.destroy({ children: true });
      b = undefined;
      this.bubbles.delete(key);
    }
    if (!b) {
      b = new Container();
      b.label = rebuildKey;
      build(b);
      this.overlay.addChild(b);
      this.bubbles.set(key, b);
    }
    return b;
  }

  private dropBubble(key: string) {
    const b = this.bubbles.get(key);
    if (!b) return;
    b.destroy({ children: true });
    this.bubbles.delete(key);
  }

  private customerBubble(key: string, c: SimCustomer, a: Chibi) {
    if (c.state === "seated" && c.order) {
      const tex = dishTexture(c.order);
      const special = !!this.sim && c.order === this.sim.dishOfDay;
      const b = this.bubble(
        key,
        (box) => {
          const g = new Graphics();
          // Bong bóng trắng bo tròn có đuôi nhọn
          g.roundRect(-21, -46, 42, 40, 14).fill(0xffffff).stroke({ width: 1.5, color: OUTLINE, alpha: 0.45 });
          g.poly([-6, -7, 6, -7, 0, 3]).fill(0xffffff);
          g.moveTo(-6, -6).lineTo(0, 3).lineTo(6, -6).stroke({ width: 1.5, color: OUTLINE, alpha: 0.45 });
          g.roundRect(-17, -43, 20, 6, 3).fill({ color: 0xffffff, alpha: 0.9 });
          const ring = new Graphics();
          ring.label = "ring";
          box.addChild(g, ring);
          if (tex) {
            const sp = new Sprite(tex);
            sp.anchor.set(0.5);
            sp.width = sp.height = 27;
            sp.position.set(0, -26);
            box.addChild(sp);
          } else {
            const d = new Graphics();
            drawDish(d, 0, -24, RECIPES[c.order!], 0.95);
            box.addChild(d);
          }
          if (special) {
            const k = new Graphics();
            drawCrown(k, 15, -44, 0.9);
            box.addChild(k);
          }
          if (c.isVip) {
            const v = new Graphics();
            v.roundRect(-14, -58, 28, 11, 5.5).fill(0xfacc15).stroke({ width: 1.2, color: 0xa16207 });
            const t = new Text({ text: "VIP", style: textStyle(8, "#7c2d12") });
            t.anchor.set(0.5);
            t.position.set(0, -52.5);
            box.addChild(v, t);
          }
        },
        `order:${c.order}:${tex ? 1 : 0}:${special ? 1 : 0}:${c.isVip ? 1 : 0}`,
      );
      const ring = b.getChildByLabel("ring") as Graphics | null;
      const f = Math.max(0, Math.min(1, c.patience / c.maxPatience));
      const served = !!c.waiterId;
      if (ring) {
        // Vòng kiên nhẫn: xanh → hổ phách → đỏ (rung khi sắp hết)
        const color = served || f > 0.5 ? 0x22c55e : f > 0.25 ? 0xf59e0b : 0xef4444;
        ring.clear();
        ring.circle(0, -26, 16).stroke({ width: 3.6, color: 0xe7e5e4 });
        if (f > 0) {
          ring.moveTo(0, -42);
          ring.arc(0, -26, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (served ? 1 : f));
          ring.stroke({ width: 3.6, color, cap: "round" });
        }
      }
      const shake = !served && f <= 0.25 ? Math.sin(this.time * 38) * 1.6 : 0;
      b.position.set(a.root.x + shake, a.root.y - 50);
      return;
    }
    if (c.state === "leaving" && (c.soldOut || c.scared)) {
      const text = c.soldOut ? "Hết món rồi..." : "Á, chuột!";
      const b = this.bubble(
        key,
        (box) => {
          const t = new Text({ text, style: textStyle(10, c.soldOut ? "#9a3412" : "#be123c") });
          t.anchor.set(0.5);
          const w = Math.ceil(t.width) + 16;
          const g = new Graphics();
          g.roundRect(-w / 2, -26, w, 20, 10).fill(0xffffff).stroke({ width: 1.5, color: c.soldOut ? 0xf97316 : 0xf43f5e });
          g.poly([-5, -7, 5, -7, 0, 0]).fill(0xffffff);
          t.position.set(0, -16);
          box.addChild(g, t);
        },
        c.soldOut ? "soldout" : "scared",
      );
      b.position.set(a.root.x, a.root.y - 46);
      return;
    }
    if (c.state === "leaving" && c.angry) {
      const b = this.bubble(
        key,
        (box) => {
          const g = new Graphics();
          g.roundRect(-11, -24, 22, 22, 8).fill(0xfee2e2).stroke({ width: 1.5, color: 0xef4444 });
          g.roundRect(-1.5, -20, 3, 9, 1.5).fill(0xdc2626);
          g.circle(0, -7, 1.8).fill(0xdc2626);
          box.addChild(g);
        },
        "angry",
      );
      b.position.set(a.root.x, a.root.y - 46);
      return;
    }
    this.dropBubble(key);
  }

  private staffBubble(key: string, s: SimStaff, a: Chibi) {
    if (s.status === "RESTING") {
      const b = this.bubble(
        key,
        (box) => {
          const g = new Graphics();
          g.roundRect(-18, -12, 36, 16, 8).fill(0xe0f2fe).stroke({ width: 1, color: 0x7dd3fc });
          const t = new Text({ text: "Nghỉ", style: textStyle(10, "#0369a1") });
          t.anchor.set(0.5);
          t.position.set(0, -4);
          box.addChild(g, t);
        },
        "rest",
      );
      b.position.set(a.root.x, a.root.y - 60);
      return;
    }
    if (s.asleep) {
      const b = this.bubble(
        key,
        (box) => {
          const t = new Text({ text: "Z z z", style: textStyle(13, "#4338ca", "#ffffff", 3) });
          t.anchor.set(0.5);
          box.addChild(t);
        },
        "sleep",
      );
      b.position.set(a.root.x + 10, a.root.y - 62 - Math.sin(this.time * 2) * 3);
      b.alpha = 0.7 + Math.sin(this.time * 3) * 0.3;
      return;
    }
    if (s.energy < 20) {
      const b = this.bubble(
        key,
        (box) => {
          const g = new Graphics();
          g.poly([0, -10, 4, -2, 0, 2, -4, -2]).fill(0x38bdf8);
          box.addChild(g);
        },
        "tired",
      );
      b.position.set(a.root.x + 11, a.root.y - 42 + Math.sin(this.time * 2) * 2);
      return;
    }
    this.dropBubble(key);
  }

  private syncFloats(sim: Simulation) {
    const live = new Set<number>();
    for (const f of sim.floats) {
      live.add(f.id);
      let c = this.floats.get(f.id);
      if (!c) {
        c = new Container();
        const t = new Text({ text: f.text, style: textStyle(15, f.color, "#ffffff", 4) });
        t.anchor.set(0, 0.5);
        const icon = new Graphics();
        if (f.icon === "coin") drawCoin(icon, -9, 0);
        else if (f.icon === "star") drawStar(icon, -9, 0);
        c.addChild(icon, t);
        this.overlay.addChild(c);
        this.floats.set(f.id, c);
        if (!sim.readOnly && this.cb.onReward && (f.icon === "coin" || f.text.endsWith("EXP"))) {
          const p = P(f.x, f.y);
          const s = this.world.scale.x;
          this.cb.onReward(f.icon === "coin" ? "coin" : "exp", this.world.x + p.x * s, this.world.y + (p.y - 40) * s);
        }
      }
      const p = P(f.x, f.y);
      c.position.set(p.x - 8, p.y - 48 - f.age * 26);
      c.alpha = Math.max(0, 1 - f.age / 1.6);
    }
    for (const [id, c] of this.floats)
      if (!live.has(id)) {
        c.destroy({ children: true });
        this.floats.delete(id);
      }
  }

  /* ───────── Camera & input ───────── */

  fit() {
    const scene = this.scene;
    if (!scene) return;
    const n = scene.gridSize;
    const left = P(0, n).x - 16;
    const right = P(n, 0).x + 16;
    const top = P(0, 0).y - WALL_H - 10;
    const bottom = P(n, n + 1.3).y + 6;
    const sw = this.app.screen.width;
    const sh = this.app.screen.height - this.padTop - this.padBottom;
    const scale = Math.max(0.35, Math.min(1.6, Math.min(sw / (right - left), sh / (bottom - top))));
    this.world.scale.set(scale);
    this.world.position.set(sw / 2 - ((left + right) / 2) * scale, this.padTop + sh / 2 - ((top + bottom) / 2) * scale);
  }

  zoomBy(factor: number) {
    this.zoomAt(this.app.screen.width / 2, this.app.screen.height / 2, factor);
  }

  private zoomAt(sx: number, sy: number, factor: number) {
    const old = this.world.scale.x;
    const next = Math.max(0.3, Math.min(2.5, old * factor));
    const wx = (sx - this.world.x) / old;
    const wy = (sy - this.world.y) / old;
    this.world.scale.set(next);
    this.world.position.set(sx - wx * next, sy - wy * next);
  }

  private local(e: PointerEvent | WheelEvent) {
    const r = this.app.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private toWorld(sx: number, sy: number) {
    const s = this.world.scale.x;
    return { x: (sx - this.world.x) / s, y: (sy - this.world.y) / s };
  }

  private cellAt(sx: number, sy: number): Cell {
    const w = this.toWorld(sx, sy);
    const g = screenToGrid(w.x, w.y);
    return { gx: Math.floor(g.gx), gy: Math.floor(g.gy) };
  }

  /** Đồ hoặc nhân viên dưới điểm chạm (ưu tiên vật ở gần người xem) */
  private pick(sx: number, sy: number): TapInfo {
    const cell = this.cellAt(sx, sy);
    const w = this.toWorld(sx, sy);
    let staffId: string | null = null;
    if (this.sim)
      for (const s of this.sim.staff) {
        const p = P(s.pos.x, s.pos.y);
        if (Math.abs(w.x - p.x) < 13 && w.y < p.y + 4 && w.y > p.y - 50) staffId = s.id;
      }
    let pestId: number | null = null;
    if (this.sim && !this.sim.readOnly)
      for (const m of this.sim.pests) {
        const p = P(m.pos.x, m.pos.y);
        if (Math.abs(w.x - p.x) < 18 && w.y < p.y + 8 && w.y > p.y - 22) pestId = m.id;
      }
    let itemUid: string | null = null;
    let best = -Infinity;
    for (const it of this.items.values()) {
      const { def, item } = it;
      let hit = false;
      if (def.mount === "wall") {
        const onRight = item.gy === 0;
        const a = onRight ? P(item.gx, 0, 84) : P(0, item.gy, 84);
        const b = onRight ? P(item.gx + 1, 0, 42) : P(0, item.gy + 1, 42);
        hit = w.x >= Math.min(a.x, b.x) && w.x <= Math.max(a.x, b.x) && w.y >= Math.min(a.y, b.y) - 6 && w.y <= Math.max(a.y, b.y) + 6;
      } else {
        const { w: fw, h: fh } = footprint(def, item.rot);
        const corners = [P(item.gx, item.gy), P(item.gx + fw, item.gy), P(item.gx + fw, item.gy + fh), P(item.gx, item.gy + fh)];
        const xs = corners.map((c) => c.x);
        const ys = corners.map((c) => c.y);
        const inFoot = cell.gx >= item.gx && cell.gx < item.gx + fw && cell.gy >= item.gy && cell.gy < item.gy + fh;
        hit = inFoot || (w.x >= Math.min(...xs) + 8 && w.x <= Math.max(...xs) - 8 && w.y <= Math.max(...ys) - 6 && w.y >= Math.min(...ys) - HEIGHT[def.style]);
      }
      if (!hit) continue;
      const d = def.mount === "wall" ? -100 : item.gx + item.gy;
      if (d > best) [best, itemUid] = [d, item.uid];
    }
    return { gx: cell.gx, gy: cell.gy, itemUid, staffId, pestId };
  }

  private onDown = (e: PointerEvent) => {
    const p = this.local(e);
    this.pointers.set(e.pointerId, p);
    try {
      this.app.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* bỏ qua */
    }
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.drag = null;
      this.pinch = {
        d: Math.hypot(a.x - b.x, a.y - b.y),
        scale: this.world.scale.x,
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2,
        wx: this.world.x,
        wy: this.world.y,
      };
      return;
    }
    if (this.pointers.size > 2) return;
    const item = this.cb.onDragStart?.(this.pick(p.x, p.y)) ?? false;
    this.drag = { mode: item ? "item" : "pan", sx: p.x, sy: p.y, wx: this.world.x, wy: this.world.y, moved: false };
  };

  private onMove = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) return;
    const p = this.local(e);
    this.pointers.set(e.pointerId, p);
    if (this.pinch && this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const next = Math.max(0.3, Math.min(2.5, (this.pinch.scale * d) / Math.max(1, this.pinch.d)));
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const wx = (this.pinch.mx - this.pinch.wx) / this.pinch.scale;
      const wy = (this.pinch.my - this.pinch.wy) / this.pinch.scale;
      this.world.scale.set(next);
      this.world.position.set(mx - wx * next, my - wy * next);
      return;
    }
    const d = this.drag;
    if (!d) return;
    if (!d.moved && Math.hypot(p.x - d.sx, p.y - d.sy) > 6) d.moved = true;
    if (!d.moved) return;
    if (d.mode === "pan") this.world.position.set(d.wx + p.x - d.sx, d.wy + p.y - d.sy);
    else this.cb.onDragMove?.(this.cellAt(p.x, p.y));
  };

  private onUp = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) return;
    const p = this.local(e);
    this.pointers.delete(e.pointerId);
    if (this.pinch) {
      if (this.pointers.size < 2) this.pinch = null;
      this.drag = null;
      return;
    }
    const d = this.drag;
    this.drag = null;
    if (!d) return;
    if (d.mode === "item") {
      this.cb.onDragEnd?.(this.cellAt(p.x, p.y));
      if (!d.moved) this.cb.onTap(this.pick(p.x, p.y));
      return;
    }
    if (!d.moved) this.cb.onTap(this.pick(p.x, p.y));
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const p = this.local(e);
    this.zoomAt(p.x, p.y, e.deltaY < 0 ? 1.1 : 1 / 1.1);
  };
}

function textStyle(size: number, fill: string, stroke?: string, strokeWidth = 0): TextStyleOptions {
  return {
    fontFamily: FONT,
    fontSize: size,
    fontWeight: "800",
    fill,
    ...(stroke ? { stroke: { color: stroke, width: strokeWidth } } : {}),
  };
}
