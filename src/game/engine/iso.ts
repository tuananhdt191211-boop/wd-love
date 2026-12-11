import type { FurnitureDef, PlacedItem, Rot } from "../data/types";

/**
 * Lưới isometric 2:1. Ô (gx, gy) có góc trên ở gridToScreen(gx, gy); tâm ô là (gx + 0.5, gy + 0.5).
 * Hai tường sau chạy theo cạnh gx = 0 (trái) và gy = 0 (phải); mặt tiền (vỉa hè) ở cạnh gy = n.
 */
export const TILE_W = 64;
export const TILE_H = 32;

export interface Cell {
  gx: number;
  gy: number;
}

export const gridToScreen = (gx: number, gy: number) => ({ x: (gx - gy) * (TILE_W / 2), y: (gx + gy) * (TILE_H / 2) });

export const screenToGrid = (x: number, y: number) => {
  const a = x / (TILE_W / 2);
  const b = y / (TILE_H / 2);
  return { gx: (a + b) / 2, gy: (b - a) / 2 };
};

/** Kích thước chiếm ô sau khi xoay */
export function footprint(def: Pick<FurnitureDef, "w" | "h">, rot: Rot) {
  return rot % 2 === 0 ? { w: def.w, h: def.h } : { w: def.h, h: def.w };
}

export function cellsOf(item: Pick<PlacedItem, "gx" | "gy" | "rot">, def: Pick<FurnitureDef, "w" | "h">): Cell[] {
  const { w, h } = footprint(def, item.rot);
  const out: Cell[] = [];
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) out.push({ gx: item.gx + x, gy: item.gy + y });
  return out;
}

/** Độ sâu để sắp xếp vẽ: ô càng gần người xem (gx + gy lớn) càng vẽ sau. Đồ nhiều ô lấy ô gần nhất. */
export function itemDepth(item: Pick<PlacedItem, "gx" | "gy" | "rot">, def: Pick<FurnitureDef, "w" | "h">) {
  const { w, h } = footprint(def, item.rot);
  return item.gx + w - 1 + (item.gy + h - 1);
}

/** zIndex: mỗi đơn vị độ sâu cách nhau 10 để chen nhân vật (đứng giữa hai hàng ô) vào giữa */
export const zOf = (depth: number, bias = 0) => Math.round(depth * 10 + bias);

export const cellKey = (gx: number, gy: number) => gx * 64 + gy;

export const rotNext = (rot: Rot): Rot => ((rot + 1) % 4) as Rot;
