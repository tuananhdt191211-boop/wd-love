/** Các màn mở đầu dựng 3D (WebGL). File này không nhập three để Opening3D dùng được mà không tải Three.js. */
export const KINDS_3D = [
  "envelope",
  "heart",
  "gift",
  "curtain",
  "ringbox",
  "vinyl",
  "snowglobe",
  "lanterns",
  "silk",
  "champagne",
  "balloons",
  "lacquer",
  "photos",
  "foldcard",
  "doors",
  "iris",
  "emboss",
] as const;

export type Kind3D = (typeof KINDS_3D)[number];

export const is3D = (k: string): k is Kind3D => (KINDS_3D as readonly string[]).includes(k);
