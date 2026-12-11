import { Texture } from "pixi.js";
import { dishSvg, svgDataUrl } from "../art/svg";

/**
 * Texture cache cho minh họa SVG và ảnh Sprite tách nền (public/game/sprites/<id>.webp).
 * Nếu file ảnh chưa tồn tại trên server thì ghi nhận false để không gọi lại mạng và tự fallback sang đồ họa 2.5D.
 */

const SIZE = 128;
const cache = new Map<string, Texture | null>();
const missingSprites = new Set<string>();

function loadSvg(key: string, svg: string) {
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
  if (!cache.has(key)) loadSvg(key, dishSvg(id, SIZE));
  return cache.get(key) ?? null;
}

export function preloadDishTextures(ids: readonly string[]) {
  for (const id of ids) dishTexture(id);
}

/** Nạp ảnh Sprite vẽ tay từ /game/sprites/<id>.webp nếu có; trả null nếu đang tải hoặc chưa có file */
export function spriteTexture(id: string): Texture | null {
  if (missingSprites.has(id)) return null;
  const key = `spr:${id}`;
  if (!cache.has(key)) {
    cache.set(key, null);
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      cache.set(key, Texture.from(img));
    };
    img.onerror = () => {
      missingSprites.add(id);
      cache.delete(key);
    };
    img.src = `/game/sprites/${id}.webp`;
  }
  return cache.get(key) ?? null;
}
