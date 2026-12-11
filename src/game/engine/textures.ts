import { Texture } from "pixi.js";
import { dishSvg, svgDataUrl } from "../art/svg";

/**
 * Texture cache cho minh họa SVG trong cảnh Pixi: rasterize một lần (Image → canvas → Texture),
 * trả null cho tới khi ảnh nạp xong để renderer vẽ hình dự phòng.
 */

const SIZE = 128;
const cache = new Map<string, Texture | null>();

function load(key: string, svg: string) {
  cache.set(key, null);
  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = SIZE;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, SIZE, SIZE);
    cache.set(key, Texture.from(cv));
  };
  img.src = svgDataUrl(svg);
}

export function dishTexture(id: string): Texture | null {
  const key = `dish:${id}`;
  if (!cache.has(key)) load(key, dishSvg(id, SIZE));
  return cache.get(key) ?? null;
}

/** Nạp trước texture các món để bong bóng gọi món có hình ngay */
export function preloadDishTextures(ids: readonly string[]) {
  for (const id of ids) dishTexture(id);
}
