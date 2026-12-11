import { INGREDIENTS } from "../data/ingredients";
import { RECIPES } from "../data/recipes";
import type { FurnitureDef } from "../data/types";

/**
 * Minh họa vector nhiều lớp cho game (chuỗi SVG thuần, không phụ thuộc React/Pixi):
 * React chèn thẳng vào DOM (GameIcons.tsx), PixiJS rasterize thành texture (engine/textures.ts).
 * Tự vẽ 100%, không tải ảnh ngoài. id gradient có tiền tố riêng theo món để không đụng nhau.
 */

const OUT = "#3f2e21";

export const svgDoc = (body: string, vb = 64, size = vb) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}" width="${size}" height="${size}">${body}</svg>`;

export const svgDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const lg = (id: string, stops: [string, string], x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${stops[0]}"/><stop offset="1" stop-color="${stops[1]}"/></linearGradient>`;
const rg = (id: string, stops: [string, string], cx = 0.35, cy = 0.3) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="0.75"><stop offset="0" stop-color="${stops[0]}"/><stop offset="1" stop-color="${stops[1]}"/></radialGradient>`;

const shadow = (cx = 32, cy = 57, rx = 25, ry = 4.5) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${OUT}" opacity=".18"/>`;

const steam = (x: number, y: number) =>
  [0, 7, 14]
    .map((d, i) => `<path d="M${x + d - 7} ${y} c-3 -4 3 -6 0 -10 c-3 -4 3 -6 0 -10" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity="${i === 1 ? 0.85 : 0.6}"/>`)
    .join("");

const plate = (p: string, cy = 44, rx = 28, ry = 11) =>
  `${lg(`${p}pl`, ["#ffffff", "#e7e0d6"])}<ellipse cx="32" cy="${cy + 1.5}" rx="${rx}" ry="${ry}" fill="#d6cbbd"/><ellipse cx="32" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${p}pl)" stroke="${OUT}" stroke-opacity=".35"/><ellipse cx="32" cy="${cy}" rx="${rx - 6}" ry="${ry - 3}" fill="#fff" stroke="#e7e0d6"/>`;

const bowl = (p: string, band: string, broth: [string, string]) =>
  `${lg(`${p}bw`, ["#ffffff", "#d9d2c8"])}${rg(`${p}br`, broth, 0.4, 0.35)}` +
  `<path d="M7 30 C9 50 20 58 32 58 C44 58 55 50 57 30 Z" fill="url(#${p}bw)" stroke="${OUT}" stroke-opacity=".35"/>` +
  `<path d="M11 41 C19 49 45 49 53 41" fill="none" stroke="${band}" stroke-width="2.4" opacity=".85"/>` +
  `<path d="M14 45 l3 2 3 -2 3 2 3 -2 3 2 3 -2 3 2 3 -2 3 2 3 -2 3 2" fill="none" stroke="${band}" stroke-width="1.2" opacity=".6"/>` +
  `<ellipse cx="32" cy="30" rx="25.5" ry="8" fill="#fff" stroke="${OUT}" stroke-opacity=".35"/>` +
  `<ellipse cx="32" cy="30.6" rx="22.3" ry="6.2" fill="url(#${p}br)"/>`;

const shine = (x: number, y: number, rx = 5, ry = 2, rot = -20) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})" fill="#fff" opacity=".55"/>`;

const onion = (pts: [number, number][]) =>
  pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#bbf7d0" stroke="#16a34a" stroke-width="1"/>`).join("");

const herb = (x: number, y: number, r = 0, c = "#22c55e") =>
  `<path d="M${x} ${y} q4 -6 9 -2 q-4 5 -9 2z" fill="${c}" stroke="#15803d" stroke-width=".7" transform="rotate(${r} ${x} ${y})"/>`;

const egg = (x: number, y: number, s = 1) =>
  `<path d="M${x - 9 * s} ${y} c-2 -6 6 -9 10 -7 c5 -3 11 1 8 6 c3 4 -4 8 -9 6 c-5 3 -11 0 -9 -5z" fill="#fff" stroke="${OUT}" stroke-opacity=".25"/>` +
  `<circle cx="${x}" cy="${y - 1}" r="${4.6 * s}" fill="#fbbf24" stroke="#ea580c" stroke-width=".8"/><circle cx="${x - 1.4 * s}" cy="${y - 2.4}" r="${1.4 * s}" fill="#fff" opacity=".75"/>`;

const shrimp = (x: number, y: number, r = 0, s = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-7 2 C-8 -6 4 -9 7 -2 C8 2 4 5 1 3 C3 0 1 -3 -2 -2 C-4 -1 -4 2 -3 4 Z" fill="#fb923c" stroke="#c2410c" stroke-width=".9"/>` +
  `<path d="M-1 -4 l1 4 M2 -4 l0 4 M4.5 -2.5 l-1 3.5" stroke="#fed7aa" stroke-width=".8"/><path d="M-3 4 l-4 3 l1 -4z" fill="#ef4444"/></g>`;

/* ───────── 12 món ăn ───────── */

const DISHES: Record<string, (p: string) => string> = {
  banh_mi_op_la: (p) =>
    shadow() +
    plate(p) +
    lg(`${p}bm`, ["#fbbf24", "#b45309"]) +
    `<path d="M9 41 C8 33 50 25 56 33 C60 39 16 49 9 41Z" fill="url(#${p}bm)" stroke="${OUT}" stroke-opacity=".5"/>` +
    `<path d="M17 37 q4 -4 8 -3 M27 34 q4 -4 8 -3 M37 32 q4 -3 8 -2" stroke="#fde68a" stroke-width="2.2" fill="none" stroke-linecap="round"/>` +
    shine(30, 33, 9, 1.6, -12) +
    egg(40, 47, 0.8) +
    herb(18, 46, -20) +
    `<circle cx="24" cy="48" r="1.8" fill="#ef4444"/>`,
  tra_chanh_huong_duong: (p) =>
    shadow(30) +
    lg(`${p}tg`, ["#fde047", "#d97706"]) +
    `<ellipse cx="50" cy="53" rx="9" ry="3.5" fill="#78350f"/>` +
    [0, 1, 2, 3, 4].map((i) => `<ellipse cx="${45 + i * 2.5}" cy="${51 - (i % 2)}" rx="1.4" ry="2.2" fill="#292524" transform="rotate(${30 * i} ${45 + i * 2.5} ${51})"/>`).join("") +
    `<path d="M16 12 L44 12 L40 56 L20 56 Z" fill="url(#${p}tg)" opacity=".92" stroke="${OUT}" stroke-opacity=".45"/>` +
    `<rect x="20" y="22" width="8" height="8" rx="2" fill="#fff" opacity=".55" transform="rotate(12 24 26)"/><rect x="29" y="30" width="8" height="8" rx="2" fill="#fff" opacity=".45" transform="rotate(-10 33 34)"/>` +
    `<path d="M18 14 L22 54" stroke="#fff" stroke-width="2.5" opacity=".55" stroke-linecap="round"/>` +
    `<line x1="34" y1="4" x2="30" y2="40" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>` +
    `<circle cx="44" cy="13" r="8.5" fill="#fef08a" stroke="#ca8a04" stroke-width="1.6"/>` +
    [0, 60, 120, 180, 240, 300].map((a) => `<line x1="44" y1="13" x2="${(44 + 6.5 * Math.cos((a * Math.PI) / 180)).toFixed(1)}" y2="${(13 + 6.5 * Math.sin((a * Math.PI) / 180)).toFixed(1)}" stroke="#facc15" stroke-width="1"/>`).join("") +
    `<ellipse cx="30" cy="12" rx="14" ry="2.6" fill="#fff" opacity=".35"/>`,
  pho_bo: (p) =>
    shadow() +
    bowl(p, "#2563eb", ["#fde7b0", "#e9a23b"]) +
    `<path d="M14 31 q6 -3 12 0 t12 0 t12 0" stroke="#fffbeb" stroke-width="1.6" fill="none"/>` +
    `<path d="M16 28 q7 4 14 0 M33 33 q7 -3 14 0" stroke="#fffbeb" stroke-width="1.3" fill="none"/>` +
    [
      [22, 28, -15],
      [32, 31, 10],
      [41, 27, -5],
    ]
      .map(([x, y, r]) => `<g transform="rotate(${r} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="6.5" ry="3" fill="#c9776f" stroke="#8b3f3a" stroke-width=".8"/><path d="M${x - 4} ${y - 0.5} q4 -1.5 8 0" stroke="#f3c1b9" stroke-width="1" fill="none"/></g>`)
      .join("") +
    onion([
      [18, 32],
      [27, 26],
      [37, 34],
      [46, 31],
      [44, 26],
    ]) +
    herb(26, 33, -30) +
    herb(45, 29, 20, "#4ade80") +
    `<circle cx="36" cy="27" r="1.6" fill="none" stroke="#ef4444" stroke-width="1"/>` +
    shine(16, 34, 4, 1.4, 30) +
    steam(32, 20),
  bun_cha: (p) =>
    shadow() +
    `<ellipse cx="22" cy="31" rx="17" ry="7.5" fill="#e7e0d6" stroke="${OUT}" stroke-opacity=".3"/><ellipse cx="22" cy="30" rx="17" ry="7.5" fill="#fff"/>` +
    `<path d="M10 30 q4 -3 8 0 t8 0 t8 0 M12 27 q4 -2 8 0 t8 0 t6 0 M13 33 q4 -2 8 0 t8 0" stroke="#e7e5e4" stroke-width="1.6" fill="none"/>` +
    herb(30, 28, -10) +
    herb(9, 30, 40, "#4ade80") +
    `<g transform="translate(8 6)">${bowl(`${p}b`, "#0f766e", ["#fcd9a1", "#d97706"])}</g>`.replace(/M7 30 C9 50 20 58 32 58 C44 58 55 50 57 30 Z/, "M7 30 C9 48 20 54 32 54 C44 54 55 48 57 30 Z") +
    [
      [33, 35],
      [42, 33],
      [49, 37],
    ]
      .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5.5" ry="3.6" fill="#92400e" stroke="#451a03" stroke-width=".8"/><path d="M${x - 3} ${y - 1} l6 0 M${x - 3} ${y + 1} l5 0" stroke="#451a03" stroke-width=".8" opacity=".7"/><ellipse cx="${x - 1.5}" cy="${y - 1.6}" rx="2" ry=".8" fill="#fbbf24" opacity=".6"/>`)
      .join("") +
    `<rect x="36" y="38" width="5" height="2" rx="1" fill="#fb923c" transform="rotate(20 38 39)"/><rect x="45" y="32" width="5" height="2" rx="1" fill="#fdba74"/>` +
    steam(40, 26),
  mi_y_sot_bo: (p) =>
    shadow() +
    plate(p) +
    [0, 1, 2, 3, 4, 5]
      .map((i) => `<ellipse cx="${32 + Math.sin(i) * 4}" cy="${42 - i * 0.6}" rx="${17 - i * 1.6}" ry="${7 - i * 0.6}" fill="none" stroke="${i % 2 ? "#facc15" : "#fde68a"}" stroke-width="2.2"/>`)
      .join("") +
    `<path d="M22 38 C22 30 42 30 42 37 C44 41 24 44 22 38Z" fill="#dc2626" stroke="#7f1d1d" stroke-width=".8"/>` +
    [
      [27, 36],
      [33, 34],
      [38, 37],
      [30, 39],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#7f1d1d"/>`)
      .join("") +
    `<rect x="29" y="33" width="3" height="1.4" fill="#fef9c3"/><rect x="35" y="35" width="3" height="1.4" fill="#fef9c3" transform="rotate(30 36 35)"/>` +
    herb(34, 32, -40, "#16a34a") +
    shine(28, 35, 3, 1.2),
  com_tam: (p) =>
    shadow() +
    plate(p) +
    `<path d="M12 44 C10 34 30 32 34 38 C38 44 26 50 12 44Z" fill="#fafaf9" stroke="${OUT}" stroke-opacity=".25"/>` +
    [
      [16, 40],
      [21, 38],
      [26, 41],
      [19, 44],
      [29, 40],
      [24, 45],
    ]
      .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.2" ry=".6" fill="#e7e5e4"/>`)
      .join("") +
    `<circle cx="20" cy="40" r="1.2" fill="#22c55e"/><circle cx="25" cy="42" r="1" fill="#22c55e"/>` +
    lg(`${p}rb`, ["#c2410c", "#7c2d12"]) +
    `<path d="M30 34 C36 28 54 30 54 36 C54 42 38 44 32 40 Z" fill="url(#${p}rb)" stroke="#451a03" stroke-width=".8"/>` +
    `<path d="M35 33 l2 8 M40 32 l2 9 M45 32 l2 9 M50 33 l1.5 7" stroke="#431407" stroke-width="1.4" opacity=".75"/>` +
    `<path d="M52 33 l6 -3 a2 2 0 1 1 1 3 l-5 3" fill="#fef3c7" stroke="#a16207" stroke-width=".7"/>` +
    shine(40, 32, 6, 1.2, -8) +
    egg(40, 50, 0.85) +
    `<circle cx="16" cy="51" r="4" fill="#bbf7d0" stroke="#15803d" stroke-width="1.2"/><circle cx="16" cy="51" r="2" fill="#f0fdf4"/>` +
    `<circle cx="24" cy="53" r="3.6" fill="#bbf7d0" stroke="#15803d" stroke-width="1.2"/>` +
    `<path d="M50 47 a4 4 0 0 1 7 2 z" fill="#ef4444"/>`,
  goi_cuon: (p) =>
    shadow() +
    plate(p, 44, 29, 10) +
    [
      [17, 41, -12],
      [30, 39, -6],
      [43, 41, 4],
    ]
      .map(
        ([x, y, r]) =>
          `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 6}" y="${y - 12}" width="12" height="20" rx="6" fill="#fef3f2" opacity=".95" stroke="${OUT}" stroke-opacity=".3"/>` +
          `<path d="M${x - 4} ${y - 4} q4 -5 8 0" fill="#fb923c" opacity=".75"/><path d="M${x - 4} ${y + 1} q4 4 8 0" fill="#86efac" opacity=".8"/>` +
          `<path d="M${x - 3} ${y - 9} l6 0" stroke="#fff" stroke-width="1.6" opacity=".8"/></g>`,
      )
      .join("") +
    `<ellipse cx="50" cy="52" rx="7" ry="3.2" fill="#fff" stroke="${OUT}" stroke-opacity=".3"/><ellipse cx="50" cy="51.6" rx="5.6" ry="2.2" fill="#a16207"/><circle cx="49" cy="51" r=".9" fill="#fde68a"/><circle cx="51.5" cy="51.8" r=".9" fill="#fde68a"/>`,
  banh_xeo: (p) =>
    shadow() +
    plate(p) +
    `<path d="M8 40 C10 30 22 30 26 34 C30 26 46 28 46 38 Z" fill="#4ade80" stroke="#15803d" stroke-width=".8"/>` +
    lg(`${p}bx`, ["#fde047", "#ea580c"]) +
    `<path d="M11 45 A21 15 0 0 1 54 45 Z" fill="url(#${p}bx)" stroke="#9a3412" stroke-width="1"/>` +
    `<path d="M13 44 q2 -3 4 0 t4 0 t4 0 t4 0 t4 0 t4 0 t4 0 t4 0 t4 0 t3 0" stroke="#c2410c" stroke-width="1.4" fill="none"/>` +
    [
      [24, 39, 2],
      [36, 36, 3],
      [44, 41, 4],
      [30, 42, 2],
    ]
      .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * 0.6}" fill="#fef08a" opacity=".7"/>`)
      .join("") +
    shrimp(28, 47, 10, 0.8) +
    shrimp(42, 48, -15, 0.75) +
    `<path d="M18 50 l8 -2 M22 52 l7 -3" stroke="#fefce8" stroke-width="1.6" stroke-linecap="round"/>` +
    shine(30, 34, 8, 1.6, -10),
  che_khuc_bach: (p) =>
    shadow(32, 58, 17, 3.6) +
    lg(`${p}cg`, ["#fff1f2", "#fecdd3"]) +
    `<path d="M12 18 L52 18 L46 54 Q32 60 18 54 Z" fill="url(#${p}cg)" opacity=".85" stroke="${OUT}" stroke-opacity=".4"/>` +
    [
      [22, 30, "#fff"],
      [33, 27, "#fbcfe8"],
      [41, 32, "#bbf7d0"],
      [27, 40, "#fff"],
      [37, 43, "#fde68a"],
      [24, 49, "#fbcfe8"],
    ]
      .map(([x, y, c]) => `<rect x="${x}" y="${y}" width="8" height="8" rx="2" fill="${c}" stroke="#fda4af" stroke-width=".6" transform="rotate(${(Number(x) * 7) % 25} ${Number(x) + 4} ${Number(y) + 4})"/>`)
      .join("") +
    `<circle cx="31" cy="37" r="2" fill="#dc2626"/><circle cx="44" cy="41" r="1.8" fill="#dc2626"/><circle cx="22" cy="44" r="1.7" fill="#dc2626"/>` +
    `<ellipse cx="34" cy="23" rx="3" ry="1.4" fill="#fde68a" transform="rotate(-20 34 23)"/><ellipse cx="26" cy="24" rx="3" ry="1.4" fill="#fef3c7" transform="rotate(25 26 24)"/>` +
    `<ellipse cx="32" cy="18" rx="20" ry="4" fill="#fff" opacity=".6" stroke="${OUT}" stroke-opacity=".3"/>` +
    `<path d="M15 20 L19 52" stroke="#fff" stroke-width="2.4" opacity=".6" stroke-linecap="round"/>` +
    `<path d="M44 6 L40 30" stroke="#a8a29e" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="45" cy="5" rx="3" ry="2" fill="#d6d3d1"/>`,
  bun_bo_hue: (p) =>
    shadow() +
    bowl(p, "#b91c1c", ["#fb923c", "#c2410c"]) +
    [
      [18, 29],
      [26, 33],
      [38, 27],
      [47, 32],
      [34, 33],
    ]
      .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="1.1" fill="#dc2626" opacity=".85"/>`)
      .join("") +
    `<path d="M15 31 q6 -3 12 0 t12 0 t12 0" stroke="#fff7ed" stroke-width="1.5" fill="none"/>` +
    `<g transform="rotate(-10 24 28)"><ellipse cx="24" cy="28" rx="6" ry="3" fill="#7f1d1d"/><path d="M20 27.5 q4 -1.4 8 0" stroke="#f87171" fill="none"/></g>` +
    `<circle cx="38" cy="30" r="5" fill="#fcd9b6" stroke="#b45309" stroke-width="1"/><circle cx="38" cy="30" r="2" fill="#fde68a" stroke="#b45309" stroke-width=".6"/>` +
    `<rect x="44" y="25" width="7" height="3" rx="1.2" fill="#a16207"/>` +
    onion([
      [29, 26],
      [32, 34],
      [46, 29],
    ]) +
    herb(17, 31, -10) +
    `<path d="M50 22 a5 5 0 0 1 6 5 l-6 0z" fill="#a3e635" stroke="#4d7c0f" stroke-width=".8"/>` +
    shine(16, 34, 4, 1.4, 30) +
    steam(32, 20),
  lau_hai_san: (p) =>
    shadow(32, 58, 26, 4) +
    `<rect x="18" y="48" width="28" height="8" rx="3" fill="#44403c" stroke="${OUT}" stroke-opacity=".5"/><path d="M26 49 q2 -4 4 0 q2 -5 4 0 q2 -4 4 0" fill="#60a5fa"/>` +
    lg(`${p}pt`, ["#57534e", "#1c1917"]) +
    `<path d="M6 28 C6 46 16 50 32 50 C48 50 58 46 58 28 Z" fill="url(#${p}pt)" stroke="${OUT}" stroke-opacity=".6"/>` +
    `<path d="M3 30 q-2 -5 4 -5 M61 30 q2 -5 -4 -5" stroke="#292524" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<ellipse cx="32" cy="28" rx="26" ry="8" fill="#a8a29e" stroke="#44403c"/>` +
    rg(`${p}lb`, ["#f87171", "#b91c1c"]) +
    `<ellipse cx="32" cy="28.5" rx="23" ry="6.4" fill="url(#${p}lb)"/>` +
    shrimp(21, 27, -20, 0.8) +
    shrimp(40, 29, 15, 0.85) +
    `<path d="M28 25 a5 4 0 0 1 9 0 z" fill="#e7e5e4" stroke="#78716c" stroke-width=".8"/><path d="M30 25 l2 -3 M33 25 l0 -3.4 M35 25 l-1 -3" stroke="#a8a29e" stroke-width=".6"/>` +
    `<ellipse cx="47" cy="25" rx="4" ry="2.4" fill="#92400e"/><rect x="46" y="25" width="2" height="3" fill="#fef3c7"/>` +
    `<path d="M14 30 a4 4 0 0 1 7 0 z" fill="#ef4444"/>` +
    herb(29, 32, -10, "#4ade80") +
    [
      [17, 26],
      [26, 31],
      [44, 31],
      [36, 26],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="none" stroke="#fecaca" stroke-width=".8"/>`)
      .join("") +
    steam(32, 18),
  ca_hoi_sot_bo: (p) =>
    shadow() +
    plate(p) +
    `<ellipse cx="34" cy="46" rx="18" ry="6" fill="#fde68a" stroke="#eab308" stroke-width=".8"/>` +
    [0, 1, 2].map((i) => `<rect x="${14 + i * 3}" y="${36 + i * 2}" width="22" height="2.8" rx="1.4" fill="#16a34a" stroke="#14532d" stroke-width=".5" transform="rotate(-25 ${24 + i * 3} ${37 + i * 2})"/>`).join("") +
    lg(`${p}sl`, ["#fdba74", "#ea580c"]) +
    `<path d="M26 34 C30 28 50 30 52 36 C54 44 32 46 27 41 Z" fill="url(#${p}sl)" stroke="#9a3412" stroke-width=".9"/>` +
    `<path d="M32 33 q2 5 0 10 M38 32 q2 6 0 11 M44 32 q2 6 0 11" stroke="#fff7ed" stroke-width="1.4" fill="none" opacity=".85"/>` +
    `<path d="M27 34 C31 29 49 30 51 34" stroke="#7c2d12" stroke-width="2" fill="none" opacity=".6"/>` +
    `<path d="M48 48 a6 6 0 0 1 10 -3 z" fill="#fef08a" stroke="#ca8a04" stroke-width=".8"/>` +
    herb(40, 30, -20, "#16a34a") +
    shine(36, 33, 6, 1.2, -8),
};

export const DISH_IDS = Object.keys(DISHES);


function gourmetDishArt(id: string, p: string, c: string, a: string, shape: string, cuisine: string): string {
  const s = shadow();
  const pl = plate(p);
  const st = steam(32, 15);

  if (id.includes("pizza")) {
    return (
      s + pl +
      `<circle cx="32" cy="39" r="19" fill="#c26d1f" stroke="${OUT}" stroke-opacity=".5"/>` +
      `<circle cx="32" cy="39" r="16" fill="#fef08a"/>` +
      `<circle cx="32" cy="39" r="14.2" fill="${c}" opacity=".55"/>` +
      `<path d="M16 39 H48 M32 23 V55 M21 28 L43 50 M43 28 L21 50" stroke="#92400e" stroke-width=".9" opacity=".45"/>` +
      [[24, 33], [39, 32], [26, 44], [38, 44], [32, 39], [31, 29]].map(([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="2.6" fill="${a}" stroke="#7f1d1d" stroke-width=".6"/>`
      ).join("") +
      herb(33, 33, -15, "#16a34a") + herb(28, 42, 25, "#22c55e") + shine(25, 31, 4, 1.3, -25)
    );
  }

  if (id.includes("sushi") || id.includes("sashimi") || id.includes("omakase") || id.includes("kimbap") || id.includes("onigiri")) {
    if (id.includes("onigiri")) {
      return (
        s + pl +
        `<path d="M32 20 L48 47 Q32 52 16 47 Z" fill="#ffffff" stroke="${OUT}" stroke-opacity=".45" stroke-linejoin="round"/>` +
        `<rect x="24" y="38" width="16" height="11" rx="2" fill="#14532d"/>` +
        `<circle cx="32" cy="31" r="3" fill="#fb923c" stroke="#c2410c" stroke-width=".6"/>`
      );
    }
    return (
      s +
      `<rect x="8" y="30" width="48" height="23" rx="4.5" fill="#5c2e14" stroke="${OUT}" stroke-opacity=".6"/>` +
      `<rect x="10" y="32" width="44" height="19" rx="3" fill="#8b4513"/>` +
      [20, 32, 44].map((x) =>
        `<rect x="${x - 5}" y="35" width="10" height="13" rx="3" fill="#ffffff" stroke="#d6d3d1" stroke-width=".7"/>` +
        `<ellipse cx="${x}" cy="37" rx="5.8" ry="3.4" fill="${c}" stroke="${OUT}" stroke-opacity=".35"/>` +
        `<path d="M${x - 3.5} 36 L${x + 3.5} 38.5" stroke="#fff" stroke-width=".9" opacity=".65"/>`
      ).join("") +
      `<circle cx="14" cy="47" r="2.4" fill="#84cc16" stroke="#365314" stroke-width=".5"/>` +
      `<ellipse cx="49" cy="47" rx="3.4" ry="2" fill="#fda4af"/>`
    );
  }

  if (id.includes("burger") || id.includes("hotdog") || id.includes("banh_mi") || id.includes("croissant")) {
    if (id.includes("burger")) {
      return (
        s + pl +
        `<ellipse cx="32" cy="47" rx="16.5" ry="5" fill="#d97706" stroke="${OUT}" stroke-opacity=".5"/>` +
        `<ellipse cx="32" cy="42.5" rx="17" ry="4.5" fill="#6b2c10"/>` +
        `<path d="M15 40 L23 45 L32 39 L41 45 L49 40 L46 37 L18 37 Z" fill="#facc15"/>` +
        `<path d="M15 37 Q20 33.5 26 37 T38 37 T49 37" stroke="#22c55e" stroke-width="3.2" fill="none" stroke-linecap="round"/>` +
        `<path d="M16 36 C16 22 48 22 48 36 Z" fill="#f59e0b" stroke="${OUT}" stroke-opacity=".45"/>` +
        [[24, 29], [31, 27], [38, 29], [28, 32.5], [36, 32.5]].map(([x, y]) =>
          `<ellipse cx="${x}" cy="${y}" rx="1.5" ry=".85" fill="#fef3c7"/>`
        ).join("")
      );
    }
    return (
      s + pl +
      lg(`${p}bm`, ["#fbbf24", "#b45309"]) +
      `<ellipse cx="32" cy="40" rx="20" ry="8.5" fill="url(#${p}bm)" stroke="${OUT}" stroke-opacity=".5" transform="rotate(-8 32 40)"/>` +
      `<path d="M15 39 Q32 33 49 38" stroke="#78350f" stroke-width="2.5" fill="none" opacity=".6"/>` +
      `<path d="M18 38 Q25 35 32 38 T46 37" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
      herb(25, 36, -20, "#22c55e") + herb(39, 36, 20, "#16a34a")
    );
  }

  if (id.includes("khoai_tay") || id.includes("ga_ran") || id.includes("fish_and_chips") || id.includes("takoyaki")) {
    if (id.includes("khoai_tay")) {
      return (
        shadow(32, 57, 16, 3.6) +
        [20, 24, 28, 32, 36, 40, 44].map((x, i) =>
          `<rect x="${x - 2.2}" y="${14 + (i % 3) * 3}" width="4.4" height="24" rx="1.5" fill="#facc15" stroke="#b45309" stroke-width=".7" transform="rotate(${(i - 3) * 4} ${x} 32)"/>`
        ).join("") +
        `<path d="M16 28 Q32 34 48 28 L44 54 Q32 58 20 54 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1"/>` +
        `<circle cx="32" cy="43" r="5" fill="#fde047"/>`
      );
    }
    return (
      s + pl +
      [[22, 39], [33, 36], [42, 40], [28, 44], [38, 45]].map(([x, y]) =>
        `<ellipse cx="${x}" cy="${y}" rx="6.8" ry="4.5" fill="${c}" stroke="#78350f" stroke-width=".9"/>`
      ).join("") +
      `<circle cx="48" cy="46" r="4.5" fill="#dc2626" stroke="#fff" stroke-width="1"/>` +
      herb(18, 44, -20, "#22c55e")
    );
  }

  if (id.includes("dimsum") || id.includes("ha_cao") || id.includes("tieu_long_bao") || id.includes("mochi")) {
    return (
      s +
      `<ellipse cx="32" cy="47" rx="22" ry="8" fill="#a16207" stroke="${OUT}" stroke-opacity=".55"/>` +
      `<ellipse cx="32" cy="42" rx="22" ry="8" fill="#d97706" stroke="${OUT}" stroke-opacity=".45"/>` +
      `<ellipse cx="32" cy="42" rx="19" ry="6.2" fill="#fef3c7"/>` +
      [[22, 40], [32, 38], [42, 40], [27, 44.5], [37, 44.5]].map(([x, y]) =>
        `<ellipse cx="${x}" cy="${y}" rx="5.5" ry="4" fill="${c}" stroke="${OUT}" stroke-opacity=".35"/>` +
        `<circle cx="${x}" cy="${y - 1.5}" r="1.4" fill="${a}"/>`
      ).join("") + st
    );
  }

  if (id.includes("wagyu") || id.includes("wellington") || id.includes("bit_tet") || id.includes("suon") || id.includes("vit_quay") || id.includes("uc_vit") || id.includes("tom_hum") || id.includes("cua") || id.includes("ba_chi") || id.includes("ga_kung_pao")) {
    return (
      s + pl +
      lg(`${p}st`, [c, a]) +
      `<path d="M13 41 C12 28 45 26 51 37 C53 46 20 49 13 41Z" fill="url(#${p}st)" stroke="${OUT}" stroke-opacity=".55" stroke-width="1.1"/>` +
      `<path d="M21 33 l6 10 M29 32 l6 11 M37 33 l5 9" stroke="#292524" stroke-width="1.6" opacity=".55" stroke-linecap="round"/>` +
      `<rect x="28" y="34" width="7.5" height="5.5" rx="1.5" fill="#fef08a" stroke="#ca8a04" stroke-width=".7"/>` +
      `<circle cx="19" cy="45" r="3" fill="#ef4444"/><circle cx="45" cy="44" r="3" fill="#facc15"/>` +
      herb(43, 33, 20, "#16a34a") + shine(26, 34, 6, 1.4, -10)
    );
  }

  if (cuisine === "dessert" || id.includes("cake") || id.includes("tiramisu") || id.includes("flan") || id.includes("bingsu") || id.includes("lava") || id.includes("panna") || id.includes("che_")) {
    if (id.includes("bingsu")) {
      return (
        s + bowl(p, "#f59e0b", ["#fffbeb", "#fef08a"]) +
        `<path d="M15 32 Q32 8 49 32 Z" fill="#fffbeb" stroke="#fde68a" stroke-width=".9"/>` +
        `<path d="M21 28 Q32 15 43 28 Z" fill="${c}" opacity=".9"/>` +
        `<circle cx="32" cy="16" r="3.5" fill="#f43f5e"/>` +
        herb(37, 15, 25, "#22c55e")
      );
    }
    if (id.includes("pancake")) {
      return (
        s + pl +
        [45, 40, 35].map((y) => `<ellipse cx="32" cy="${y}" rx="15" ry="4.8" fill="#f59e0b" stroke="#92400e" stroke-width=".8"/>`).join("") +
        `<path d="M21 35 Q32 39 43 35 Q41 42 36 40 Q32 45 27 40 Z" fill="#d97706" opacity=".85"/>` +
        `<rect x="28" y="30" width="8" height="4.5" rx="1" fill="#fef08a" stroke="#ca8a04" stroke-width=".6"/>` +
        `<circle cx="24" cy="32" r="2.6" fill="#f43f5e"/><circle cx="40" cy="32" r="2.6" fill="#f43f5e"/>`
      );
    }
    if (id.includes("flan")) {
      return (
        s + pl +
        `<path d="M18 44 L22 30 L42 30 L46 44 Q32 49 18 44 Z" fill="#fef08a" stroke="#ca8a04" stroke-width=".8"/>` +
        `<ellipse cx="32" cy="30" rx="10" ry="3.5" fill="#92400e"/>` +
        `<path d="M22 31 Q26 37 29 33 T37 35 T42 31" stroke="#b45309" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
      );
    }
    if (shape === "glass" || id.includes("panna") || id.includes("che_")) {
      return (
        shadow(32, 57, 15, 3.5) +
        lg(`${p}ds`, [c, a]) +
        `<path d="M16 19 L48 19 L42 54 Q32 58 22 54 Z" fill="url(#${p}ds)" stroke="${OUT}" stroke-opacity=".45"/>` +
        `<ellipse cx="32" cy="19" rx="16" ry="4" fill="#fffbeb" stroke="${OUT}" stroke-opacity=".25"/>` +
        `<circle cx="26" cy="34" r="3" fill="#fff" opacity=".8"/><circle cx="37" cy="38" r="2.8" fill="${a}"/><circle cx="30" cy="45" r="2.6" fill="#22c55e"/>` +
        `<circle cx="32" cy="16" r="3.4" fill="#e11d48"/>` + herb(36, 15, 22, "#22c55e")
      );
    }
    return (
      s + pl +
      `<path d="M15 43 L32 28 L49 36 L49 47 L32 52 L15 47 Z" fill="${c}" stroke="${OUT}" stroke-opacity=".45" stroke-linejoin="round"/>` +
      `<path d="M15 43 L32 28 L49 36 L32 42 Z" fill="${a}"/>` +
      `<path d="M15 45 L32 49 L49 44" stroke="#fffbeb" stroke-width="2" fill="none" opacity=".9"/>` +
      `<circle cx="32" cy="33.5" r="3.6" fill="#fffbeb"/>` +
      `<circle cx="32" cy="31" r="2.2" fill="#e11d48"/>` + herb(36, 30, 20, "#22c55e")
    );
  }

  if (shape === "glass" || cuisine === "drink") {
    return (
      shadow(32, 57, 14, 3.4) +
      lg(`${p}gl`, [c, a]) +
      `<path d="M17 16 L47 16 L42 55 Q32 59 22 55 Z" fill="url(#${p}gl)" stroke="${OUT}" stroke-opacity=".45"/>` +
      `<path d="M18 16 Q32 21 46 16 Q42 9 32 10 Q22 9 18 16 Z" fill="#fffbeb" stroke="${OUT}" stroke-opacity=".25"/>` +
      `<rect x="22" y="23" width="7" height="7" rx="2" fill="#fff" opacity=".38" transform="rotate(10 25 26)"/>` +
      `<rect x="33" y="28" width="7" height="7" rx="2" fill="#fff" opacity=".32" transform="rotate(-12 36 31)"/>` +
      `<circle cx="26" cy="50" r="2.3" fill="#292524" opacity=".65"/><circle cx="32" cy="52" r="2.3" fill="#292524" opacity=".65"/><circle cx="38" cy="50" r="2.3" fill="#292524" opacity=".65"/>` +
      `<path d="M21 20 L24 51" stroke="#fff" stroke-width="2.2" opacity=".48" stroke-linecap="round"/>` +
      `<line x1="36" y1="4" x2="31" y2="45" stroke="#1c1917" stroke-width="3.2" stroke-linecap="round"/>` +
      `<circle cx="45" cy="16" r="4.6" fill="${a}" stroke="#fff" stroke-width="1"/>`
    );
  }

  if (shape === "pot") {
    const isHotpot = id.includes("lau");
    return (
      shadow(32, 58, 25, 4) +
      `<circle cx="9" cy="33" r="4" fill="none" stroke="#44403c" stroke-width="2.5"/>` +
      `<circle cx="55" cy="33" r="4" fill="none" stroke="#44403c" stroke-width="2.5"/>` +
      `<path d="M10 29 C10 47 18 52 32 52 C46 52 54 47 54 29 Z" fill="#44403c" stroke="${OUT}"/>` +
      `<ellipse cx="32" cy="29" rx="22" ry="7.5" fill="#d6d3d1"/>` +
      (isHotpot
        ? `<path d="M12 29 A20 6 0 0 1 52 29 Z" fill="${c}"/><path d="M12 29 A20 6 0 0 0 52 29 Z" fill="${a}"/><path d="M12 29 Q22 25 32 29 T52 29" stroke="#fafaf9" stroke-width="1.6" fill="none"/>`
        : `<ellipse cx="32" cy="29" rx="19.5" ry="5.8" fill="${c}"/><ellipse cx="26" cy="29" rx="6.5" ry="3" fill="${a}"/><circle cx="39" cy="30" r="3.2" fill="#fef3c7"/>`) +
      herb(33, 27, -20, "#22c55e") + st
    );
  }

  if (id.includes("salad") || id.includes("som_tum")) {
    return (
      s + bowl(p, "#854d0e", ["#dcfce7", "#86efac"]) +
      [[21, 29], [31, 27], [41, 29], [26, 32], [37, 32]].map(([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="4.5" fill="#22c55e" stroke="#15803d" stroke-width=".7"/>`
      ).join("") +
      `<ellipse cx="28" cy="29" rx="5" ry="2.6" fill="${a}"/><circle cx="39" cy="28" r="2.6" fill="#ef4444"/><circle cx="22" cy="31" r="2.2" fill="#facc15"/>`
    );
  }

  if (shape === "bowl") {
    return (
      s + bowl(p, a, [c, a]) +
      `<path d="M15 31 q5 -3 11 0 t11 0 t11 0" stroke="#fffbeb" stroke-width="1.7" fill="none" opacity=".9"/>` +
      `<ellipse cx="25" cy="29" rx="6.8" ry="3.3" fill="${a}" stroke="${OUT}" stroke-opacity=".35"/>` +
      `<ellipse cx="38" cy="29" rx="5" ry="3.3" fill="#fffbeb" stroke="#d6d3d1" stroke-width=".7"/>` +
      `<circle cx="38" cy="29" r="2.1" fill="#f59e0b"/>` +
      `<line x1="36" y1="15" x2="54" y2="22" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>` +
      `<line x1="38" y1="12" x2="55" y2="19" stroke="#92400e" stroke-width="2" stroke-linecap="round"/>` +
      herb(20, 32, -25, "#22c55e") + st
    );
  }

  if (shape === "roll") {
    return (
      s + pl +
      [[19, 41, -10], [31, 39, -2], [43, 41, 8]].map(([x, y, r]) =>
        `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 5.5}" y="${y - 10}" width="11" height="19" rx="5" fill="${c}" stroke="${OUT}" stroke-opacity=".4"/><ellipse cx="${x}" cy="${y - 5}" rx="3.8" ry="2" fill="${a}"/><path d="M${x - 3} ${y + 2} h6" stroke="#22c55e" stroke-width="1.6" stroke-linecap="round"/></g>`
      ).join("") +
      `<circle cx="49" cy="48" r="4" fill="#ea580c" stroke="#fff" stroke-width="1"/>`
    );
  }

  return (
    s + pl +
    lg(`${p}pl`, [c, a]) +
    `<path d="M14 43 C14 31 36 30 38 40 C39 47 22 49 14 43 Z" fill="url(#${p}pl)" stroke="${OUT}" stroke-opacity=".4"/>` +
    `<ellipse cx="41" cy="41" rx="9" ry="5" fill="${a}" stroke="${OUT}" stroke-opacity=".35"/>` +
    `<circle cx="26" cy="38" r="4.5" fill="#fffbeb" stroke="#e7e5e4" stroke-width=".7"/><circle cx="26" cy="38" r="2.2" fill="#f59e0b"/>` +
    herb(19, 45, -25, "#22c55e") + herb(46, 36, 25, "#16a34a") +
    `<circle cx="45" cy="46" r="2.3" fill="#ef4444"/>` + shine(29, 34, 5, 1.3, -12)
  );
}

export function dishSvg(id: string, size = 64) {
  const draw = DISHES[id];
  const p = `d${id.replace(/[^a-z]/g, "").slice(0, 8)}`;
  if (draw) return svgDoc(draw(p), 64, size);
  const r = RECIPES[id];
  if (!r) return svgDoc(shadow() + plate(p), 64, size);
  return svgDoc(gourmetDishArt(id, p, r.color, r.accent, r.shape, r.cuisine ?? "viet"), 64, size);
}

/* ───────── 20 nguyên liệu ───────── */

const INGS: Record<string, (p: string) => string> = {
  trung: () =>
    `<ellipse cx="19" cy="27" rx="8" ry="10.5" fill="#fef3c7" stroke="${OUT}" stroke-opacity=".45"/><ellipse cx="30" cy="29" rx="8" ry="10.5" fill="#fde68a" stroke="${OUT}" stroke-opacity=".45"/>${shine(16, 22, 2.4, 3.5, 20)}${shine(27, 24, 2.4, 3.5, 20)}`,
  thit_bo: (p) =>
    `${lg(`${p}m`, ["#ef4444", "#991b1b"])}<path d="M8 26 C8 14 30 10 38 18 C44 24 40 36 28 37 C18 38 8 34 8 26Z" fill="url(#${p}m)" stroke="${OUT}" stroke-opacity=".6"/>` +
    `<path d="M14 22 q6 3 10 -1 q5 -3 9 2 M13 29 q7 2 12 -2 q5 -2 9 3" stroke="#fecaca" stroke-width="1.6" fill="none" opacity=".9"/><path d="M8 26 C8 14 30 10 38 18" stroke="#fef2f2" stroke-width="3" fill="none" opacity=".7"/>`,
  thit_heo: () =>
    `<path d="M7 17 L39 17 L37 35 L9 35 Z" fill="#fda4af" stroke="${OUT}" stroke-opacity=".55"/><rect x="8" y="22" width="30" height="4" fill="#fff1f2"/><rect x="8.5" y="29" width="29" height="3" fill="#fecdd3"/><path d="M7 17 L39 17 L36 13 L10 13 Z" fill="#f3d6b8" stroke="${OUT}" stroke-opacity=".4"/>`,
  ga: (p) =>
    `${lg(`${p}g`, ["#f59e0b", "#9a3412"])}<path d="M10 22 C8 12 24 8 30 16 C34 21 30 28 25 30 L33 36" fill="url(#${p}g)" stroke="${OUT}" stroke-opacity=".55"/>` +
    `<path d="M25 30 L34 37" stroke="#fef3c7" stroke-width="3.4" stroke-linecap="round"/><circle cx="35.5" cy="37.5" r="2.6" fill="#fffbeb" stroke="#a8a29e" stroke-width=".7"/><circle cx="33.5" cy="39.5" r="2.4" fill="#fffbeb" stroke="#a8a29e" stroke-width=".7"/>${shine(15, 16, 4, 1.6, -30)}`,
  ca_hoi: (p) =>
    `${lg(`${p}s`, ["#fdba74", "#ea580c"])}<path d="M8 30 C8 18 34 12 40 22 C44 30 30 38 18 37 C12 36 8 34 8 30Z" fill="url(#${p}s)" stroke="${OUT}" stroke-opacity=".55"/>` +
    `<path d="M15 20 q3 8 0 16 M22 17 q3 9 0 19 M29 16 q3 9 0 19 M35 18 q2 7 0 14" stroke="#fff7ed" stroke-width="1.4" fill="none"/>`,
  tom: () => shrimp(24, 26, -10, 2.2),
  gao: (p) =>
    `${lg(`${p}r`, ["#f5ecd9", "#d6c4a5"])}<path d="M12 18 Q10 38 14 40 L34 40 Q38 38 36 18 Z" fill="url(#${p}r)" stroke="${OUT}" stroke-opacity=".5"/>` +
    `<path d="M12 18 C16 12 32 12 36 18 C30 20 18 20 12 18Z" fill="#fff" stroke="${OUT}" stroke-opacity=".35"/><rect x="17" y="26" width="14" height="7" rx="2" fill="#16a34a"/><path d="M20 29.5 h8" stroke="#fef9c3" stroke-width="1.4"/>` +
    [16, 22, 28, 33].map((x, i) => `<ellipse cx="${x}" cy="${16 + (i % 2)}" rx="1.6" ry=".8" fill="#e7e5e4"/>`).join(""),
  bun_pho: () =>
    `<g stroke="#e7e5e4" stroke-width="1.4" fill="none">${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${9 + i} ${16 + i * 2} q8 -5 15 0 t15 0"/>`).join("")}</g>` +
    `<path d="M10 16 q15 -5 30 0 L38 34 q-14 6 -27 0 Z" fill="#fafaf9" opacity=".75" stroke="${OUT}" stroke-opacity=".35"/><rect x="21" y="15" width="6" height="22" rx="2" fill="#fb7185"/>`,
  banh_mi: (p) =>
    `${lg(`${p}b`, ["#fbbf24", "#b45309"])}<path d="M6 30 C4 22 36 10 42 18 C46 24 12 38 6 30Z" fill="url(#${p}b)" stroke="${OUT}" stroke-opacity=".55"/>` +
    `<path d="M12 27 q3 -4 7 -3 M20 23 q3 -4 7 -3 M28 19 q3 -3 6 -2" stroke="#fde68a" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  ca_chua: (p) =>
    `${rg(`${p}t`, ["#fca5a5", "#dc2626"])}<circle cx="24" cy="27" r="12" fill="url(#${p}t)" stroke="${OUT}" stroke-opacity=".55"/>` +
    `<path d="M24 16 l-5 -3 4 4 -6 1 6 0 -2 5 3 -5 3 5 -1 -5 5 0 -5 -1 4 -4z" fill="#16a34a" stroke="#14532d" stroke-width=".6"/>${shine(19, 23, 3, 2, -30)}`,
  rau_thom: () =>
    `<path d="M24 40 L23 24 M24 40 L17 22 M24 40 L31 21" stroke="#15803d" stroke-width="1.6"/>` +
    [
      [17, 18, -30],
      [24, 14, 0],
      [31, 18, 30],
      [13, 26, -60],
      [35, 26, 60],
      [24, 22, 10],
    ]
      .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="4.6" ry="7" fill="${Number(x) % 2 ? "#22c55e" : "#4ade80"}" stroke="#15803d" stroke-width=".7" transform="rotate(${r} ${x} ${y})"/>`)
      .join("") +
    `<rect x="20" y="33" width="8" height="4" rx="1.5" fill="#f43f5e"/>`,
  nam: (p) =>
    `${rg(`${p}n`, ["#a16207", "#57290c"])}<rect x="20" y="25" width="8" height="13" rx="3.5" fill="#f5ecd9" stroke="${OUT}" stroke-opacity=".45"/>` +
    `<path d="M8 27 C8 13 40 13 40 27 C36 30 12 30 8 27Z" fill="url(#${p}n)" stroke="${OUT}" stroke-opacity=".6"/><circle cx="18" cy="20" r="1.6" fill="#fde68a" opacity=".8"/><circle cx="27" cy="18" r="1.3" fill="#fde68a" opacity=".8"/><circle cx="32" cy="23" r="1.1" fill="#fde68a" opacity=".8"/>`,
  pho_mai: (p) =>
    `${lg(`${p}c`, ["#fef08a", "#eab308"])}<path d="M6 32 L38 16 L42 30 L10 40 Z" fill="url(#${p}c)" stroke="${OUT}" stroke-opacity=".55"/><path d="M6 32 L38 16 L36 13 L8 27 Z" fill="#fef9c3" stroke="${OUT}" stroke-opacity=".35"/>` +
    `<circle cx="18" cy="31" r="2.6" fill="#ca8a04" opacity=".55"/><circle cx="28" cy="29" r="1.8" fill="#ca8a04" opacity=".55"/><circle cx="34" cy="24" r="2.2" fill="#ca8a04" opacity=".55"/>`,
  sua: (p) =>
    `${lg(`${p}k`, ["#ffffff", "#dbeafe"])}<path d="M16 16 L24 10 L32 16 L32 40 L16 40 Z" fill="url(#${p}k)" stroke="${OUT}" stroke-opacity=".55"/><path d="M16 16 L32 16" stroke="${OUT}" stroke-opacity=".35"/>` +
    `<rect x="16" y="24" width="16" height="9" fill="#3b82f6"/><path d="M19 28.5 q5 -3 10 0" stroke="#fff" stroke-width="1.4" fill="none"/>${shine(19, 20, 1.4, 3, 0)}`,
  duong: () =>
    [
      [10, 24],
      [22, 22],
      [16, 31],
      [28, 30],
    ]
      .map(([x, y]) => `<g><path d="M${x} ${y} l6 -3 l6 3 l-6 3z" fill="#fff" stroke="${OUT}" stroke-opacity=".35"/><path d="M${x} ${y} l6 3 l0 7 l-6 -3z" fill="#e7e5e4" stroke="${OUT}" stroke-opacity=".35"/><path d="M${x + 6} ${y + 3} l6 -3 l0 7 l-6 3z" fill="#d6d3d1" stroke="${OUT}" stroke-opacity=".35"/></g>`)
      .join(""),
  bo: () =>
    `<path d="M8 24 L28 14 L40 20 L20 30 Z" fill="#fefce8" stroke="${OUT}" stroke-opacity=".4"/><path d="M8 24 L20 30 L20 38 L8 32 Z" fill="#fde68a" stroke="${OUT}" stroke-opacity=".4"/><path d="M20 30 L40 20 L40 28 L20 38 Z" fill="#facc15" stroke="${OUT}" stroke-opacity=".4"/><path d="M16 22 l10 -5" stroke="#fff" stroke-width="1.6" opacity=".8"/>`,
  ot: (p) =>
    `${lg(`${p}o`, ["#f87171", "#b91c1c"])}<path d="M12 18 C20 18 34 24 38 38 C30 34 14 28 12 18Z" fill="url(#${p}o)" stroke="${OUT}" stroke-opacity=".55"/><path d="M12 18 q-3 -4 0 -8 M12 18 l-2 -3 4 0z" stroke="#15803d" stroke-width="2" fill="#16a34a"/>${shine(20, 22, 4, 1.2, 25)}`,
  nuoc_mam: (p) =>
    `${lg(`${p}f`, ["#d97706", "#78350f"])}<rect x="21" y="7" width="6" height="7" rx="1" fill="#dc2626"/><path d="M20 14 h8 l3 8 v17 a2 2 0 0 1 -2 2 h-10 a2 2 0 0 1 -2 -2 v-17z" fill="url(#${p}f)" stroke="${OUT}" stroke-opacity=".55"/>` +
    `<rect x="18" y="25" width="12" height="9" rx="1" fill="#fef3c7"/><path d="M20 28 h8 M20 31 h6" stroke="#b91c1c" stroke-width="1.2"/>${shine(20, 20, 1.2, 3, 0)}`,
  tra: () =>
    [
      [16, 22, -30],
      [27, 18, 20],
      [22, 30, 60],
      [32, 29, -10],
    ]
      .map(([x, y, r]) => `<g transform="rotate(${r} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="8" ry="4.2" fill="#65a30d" stroke="#365314" stroke-width=".8"/><path d="M${x - 7} ${y} h14" stroke="#bef264" stroke-width=".8"/></g>`)
      .join(""),
  dau_xanh: () =>
    `<ellipse cx="24" cy="35" rx="15" ry="4" fill="#a3e635" opacity=".35"/>` +
    [
      [16, 30],
      [21, 28],
      [26, 30],
      [31, 29],
      [19, 33],
      [24, 34],
      [29, 33],
      [23, 25],
      [28, 25],
      [18, 26],
      [33, 33],
    ]
      .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="2.2" fill="#84cc16" stroke="#3f6212" stroke-width=".6"/><ellipse cx="${x - 0.8}" cy="${y - 0.8}" rx=".9" ry=".5" fill="#ecfccb"/>`)
      .join(""),
};


function gourmetIngredientArt(id: string, col: string): string {
  switch (id) {
    case "bo_wagyu":
      return `<path d="M9 26 C9 14 37 12 39 23 C41 34 13 38 9 26Z" fill="#991b1b" stroke="${OUT}"/><path d="M15 21 q6 4 15 -1 M14 27 q9 3 17 -2 M20 17 l-2 13 M28 17 l-2 12" stroke="#fecdd3" stroke-width="1.5" fill="none"/>`;
    case "tom_hum":
      return `<ellipse cx="25" cy="27" rx="11.5" ry="6.5" fill="#dc2626" stroke="#7f1d1d" transform="rotate(-15 25 27)"/><circle cx="13" cy="17" r="4.2" fill="#ef4444" stroke="#7f1d1d"/><circle cx="22" cy="14" r="3.8" fill="#ef4444" stroke="#7f1d1d"/><path d="M34 31 l7 4 l-4 4 z" fill="#b91c1c"/>`;
    case "ca_ngu":
    case "ca_loc":
      return `<path d="M9 25 Q22 13 36 25 Q22 37 9 25 Z" fill="${col}" stroke="${OUT}" stroke-opacity=".55"/><path d="M35 25 L43 18 L43 32 Z" fill="${col}" stroke="${OUT}" stroke-opacity=".55"/><circle cx="16" cy="23" r="1.7" fill="#1c1917"/>`;
    case "nam_truffle":
      return `<path d="M14 28 C12 18 20 12 28 14 C36 16 37 26 33 33 C27 38 16 36 14 28Z" fill="#292524" stroke="#0c0a09"/><path d="M18 21 l4 3 l-2 4 M28 19 l3 4 l-4 5" stroke="#78716c" stroke-width="1.4" fill="none"/>`;
    case "ruou_vang":
      return `<rect x="20" y="8" width="8" height="9" rx="1.5" fill="#7f1d1d" stroke="${OUT}"/><rect x="20" y="8" width="8" height="3" rx="1" fill="#facc15"/><path d="M17 17 L31 17 L33 38 Q24 41 15 38 Z" fill="#450a0a" stroke="${OUT}"/><rect x="18" y="23" width="12" height="9" rx="1.2" fill="#fef3c7"/><circle cx="24" cy="27.5" r="2.2" fill="#b91c1c"/>`;
    case "matcha":
      return `<path d="M11 24 C11 35 17 39 24 39 C31 39 37 35 37 24 Z" fill="#3f6212" stroke="${OUT}"/><ellipse cx="24" cy="24" rx="13" ry="4.2" fill="#84cc16"/><path d="M17 24 Q24 14 31 24 Z" fill="#65a30d"/>`;
    case "mi_y":
    case "mi_soi":
      return `<rect x="12" y="13" width="24" height="25" rx="4" fill="#fffbeb" stroke="#d6d3d1"/><path d="M15 18 q4.5 -3 9 0 t9 0 M15 24 q4.5 -3 9 0 t9 0 M15 30 q4.5 -3 9 0 t9 0" stroke="${col}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    case "kim_chi":
      return `<path d="M11 30 Q14 14 28 14 Q37 20 35 32 Q22 38 11 30Z" fill="#ea580c" stroke="#9a3412"/><path d="M16 26 Q23 19 31 21 M18 30 Q25 25 32 27" stroke="#fef3c7" stroke-width="1.9" fill="none"/>`;
    case "bo_trai":
      return `<ellipse cx="24" cy="25" rx="10.5" ry="13.5" fill="#365314" stroke="${OUT}"/><ellipse cx="24" cy="26" rx="7.8" ry="10.5" fill="#bef264"/><circle cx="24" cy="29.5" r="4.4" fill="#78350f"/>`;
    case "dau_tay":
      return `<path d="M24 39 C13 33 13 18 24 16 C35 18 35 33 24 39Z" fill="#f43f5e" stroke="#9f1239"/><path d="M17 17 L24 11 L31 17 L24 19 Z" fill="#22c55e"/>`;
    case "mat_ong":
      return `<rect x="14" y="16" width="20" height="22" rx="6" fill="#f59e0b" stroke="#92400e"/><rect x="16" y="11" width="16" height="5.5" rx="2" fill="#78350f"/><rect x="17" y="22" width="14" height="9" rx="1.5" fill="#fef3c7"/>`;
    case "kem_tuoi":
      return `<path d="M13 35 Q13 24 24 24 Q35 24 35 35 Z" fill="#fff1f2" stroke="#fda4af"/><path d="M17 26 Q17 17 24 17 Q31 17 31 26 Z" fill="#ffffff" stroke="#fecdd3"/><circle cx="24" cy="14" r="2.8" fill="#e11d48"/>`;
    case "xuc_xich":
      return `<rect x="10" y="20" width="28" height="10.5" rx="5.2" fill="#dc2626" stroke="#7f1d1d" transform="rotate(-18 24 25)"/><path d="M16 24 l3 3.5 M22 22 l3 3.5 M28 20 l3 3.5" stroke="#fca5a5" stroke-width="1.4" stroke-linecap="round"/>`;
    case "dau_hu":
      return `<path d="M12 21 L24 14 L36 21 L36 33 L24 40 L12 33 Z" fill="#fefce8" stroke="#c7c2b8"/><path d="M12 21 L24 28 L36 21 M24 28 V40" stroke="#e7e5e4" stroke-width="1.3" fill="none"/>`;
    case "banh_gao":
      return [16, 24, 32].map((x, i) => `<rect x="${x - 3.2}" y="${14 + i * 2}" width="6.4" height="21" rx="3.2" fill="#fffbeb" stroke="#d6d3d1" transform="rotate(${(i - 1) * 15} ${x} 25)"/>`).join("");
    case "rong_bien":
      return `<rect x="11" y="13" width="26" height="24" rx="2.5" fill="#14532d" stroke="#052e16"/><path d="M15 19 h18 M15 25 h18 M15 31 h13" stroke="#22c55e" stroke-width="1.3" opacity=".55"/>`;
    case "khoai_tay":
      return `<ellipse cx="24" cy="26" rx="12.5" ry="9" fill="#d6b26b" stroke="#854d0e" transform="rotate(-12 24 26)"/><circle cx="19" cy="24" r="1.1" fill="#854d0e"/><circle cx="29" cy="28" r="1.2" fill="#854d0e"/>`;
    case "vit":
      return `<ellipse cx="25" cy="27" rx="11.5" ry="8" fill="#c2410c" stroke="#7c2d12"/><circle cx="15" cy="20" r="4.6" fill="#9a3412"/><path d="M9 20 l3 -1.5 v3 z" fill="#facc15"/>`;
    case "xi_dau":
      return `<rect x="20" y="9" width="8" height="6" rx="1.5" fill="#dc2626" stroke="#7f1d1d"/><path d="M17 15 L31 15 L34 38 Q24 41 14 38 Z" fill="#292524" stroke="#0c0a09"/><rect x="17" y="22" width="14" height="10" rx="1.5" fill="#fef3c7"/>`;
    case "sa_rieng":
      return `<path d="M12 36 L26 12 L31 15 L17 39 Z" fill="#bef264" stroke="#4d7c0f"/><path d="M18 38 L32 14 L36 17 L22 40 Z" fill="#d9f99d" stroke="#4d7c0f"/><circle cx="33" cy="32" r="5.5" fill="#fde68a" stroke="#a16207"/>`;
    case "dau_phong":
      return `<path d="M15 24 C12 18 18 13 23 17 C26 19 26 23 29 25 C34 28 32 36 25 36 C20 36 18 32 15 28 Z" fill="#d97706" stroke="#78350f"/><circle cx="35" cy="20" r="2.2" fill="#f59e0b"/>`;
    case "la_que":
      return `<path d="M24 39 Q24 28 24 18" stroke="#14532d" stroke-width="2" fill="none"/><path d="M24 30 C12 28 12 16 24 18 C36 16 36 28 24 30 Z" fill="#22c55e" stroke="#14532d"/><path d="M24 23 C17 16 21 9 24 12 C27 9 31 16 24 23 Z" fill="#4ade80" stroke="#14532d"/>`;
    case "ca_phe":
      return `<ellipse cx="18" cy="24" rx="7" ry="10" fill="#5c2e14" stroke="${OUT}" transform="rotate(-20 18 24)"/><ellipse cx="30" cy="28" rx="7" ry="10" fill="#78350f" stroke="${OUT}" transform="rotate(18 30 28)"/>`;
    case "chanh":
      return `<circle cx="24" cy="25" r="12" fill="#84cc16" stroke="#365314" stroke-width="1.2"/><circle cx="24" cy="25" r="8.5" fill="#ecfccb" stroke="#84cc16"/><path d="M24 16.5 v17 M15.5 25 h17" stroke="#84cc16" stroke-width=".9"/>`;
    case "hanh_toi":
      return `<ellipse cx="18" cy="28" rx="8" ry="9" fill="#f3e8ff" stroke="${OUT}" stroke-opacity=".5"/><path d="M18 19 v-6" stroke="#16a34a" stroke-width="2"/><ellipse cx="31" cy="30" rx="7.5" ry="8" fill="#fef3c7" stroke="${OUT}" stroke-opacity=".5"/>`;
    case "bot_mi":
      return `<path d="M12 16 Q10 38 15 40 L33 40 Q38 38 36 16 Z" fill="#fffbeb" stroke="${OUT}" stroke-opacity=".5"/><rect x="16" y="24" width="16" height="8" rx="2" fill="#d97706"/>`;
    case "nuoc_dua":
      return `<circle cx="24" cy="27" r="12.5" fill="#78350f" stroke="${OUT}"/><circle cx="24" cy="27" r="9.5" fill="#ffffff"/><circle cx="24" cy="27" r="6" fill="#e0f2fe"/>`;
    case "muc":
      return `<path d="M24 10 C32 10 34 22 30 29 L18 29 C14 22 16 10 24 10Z" fill="#fbcfe8" stroke="#be185d"/><path d="M18 29 q-3 6 -1 10 M24 29 v10 M30 29 q3 6 1 10" stroke="#f472b6" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    case "cua":
      return `<ellipse cx="24" cy="28" rx="11" ry="8" fill="#ea580c" stroke="#7c2d12"/><circle cx="14" cy="18" r="4.5" fill="#f97316" stroke="#7c2d12"/><circle cx="34" cy="18" r="4.5" fill="#f97316" stroke="#7c2d12"/>`;
    case "socola":
      return `<rect x="12" y="12" width="24" height="28" rx="3" fill="#451a03" stroke="${OUT}"/><path d="M12 20 h24 M20 12 v28 M28 12 v28" stroke="#78350f" stroke-width="1.3"/><rect x="12" y="29" width="24" height="11" rx="2" fill="#dc2626"/>`;
    default:
      return `<rect x="14" y="16" width="20" height="22" rx="5" fill="${col}" stroke="${OUT}" stroke-opacity=".6"/><rect x="16" y="11" width="16" height="5.5" rx="2" fill="#92400e" stroke="${OUT}" stroke-opacity=".5"/><rect x="17" y="23" width="14" height="8" rx="1.5" fill="#fffbeb" opacity=".9"/>`;
  }
}

export function ingredientSvg(id: string, rare: boolean, framed = true, size = 48) {
  const p = `i${id.replace(/[^a-z]/g, "").slice(0, 8)}${rare ? "r" : "c"}`;
  const frame = framed
    ? rare
      ? `${lg(`${p}fb`, ["#fffbeb", "#fde68a"])}${lg(`${p}fs`, ["#fde047", "#b45309"], 1, 1)}<rect x="2" y="2" width="44" height="44" rx="11" fill="url(#${p}fb)" stroke="url(#${p}fs)" stroke-width="3"/>` +
        `<path d="M39 6 l1 2.6 2.6 1 -2.6 1 -1 2.6 -1 -2.6 -2.6 -1 2.6 -1z" fill="#fff"/><path d="M8 37 l.7 1.8 1.8 .7 -1.8 .7 -.7 1.8 -.7 -1.8 -1.8 -.7 1.8 -.7z" fill="#fffbeb"/>`
      : `${lg(`${p}fb`, ["#fffbf5", "#efe4d6"])}${lg(`${p}fs`, ["#f1f5f9", "#94a3b8"], 1, 1)}<rect x="2" y="2" width="44" height="44" rx="11" fill="url(#${p}fb)" stroke="url(#${p}fs)" stroke-width="2.5"/>`
    : "";
  const draw = INGS[id];
  return svgDoc(`${frame}<ellipse cx="24" cy="40" rx="13" ry="2.6" fill="${OUT}" opacity=".15"/>${draw ? draw(p) : gourmetIngredientArt(id, INGREDIENTS[id]?.color ?? "#f59e0b")}`, 48, size);
}

/* ───────── Huy hiệu HUD ───────── */

export const coinSvg = (size = 32) =>
  svgDoc(
    `${rg("hc1", ["#fef08a", "#eab308"])}<circle cx="16" cy="17" r="13" fill="#a16207"/><circle cx="16" cy="15.5" r="13" fill="url(#hc1)" stroke="#78350f" stroke-width="1.5"/>` +
      `<circle cx="16" cy="15.5" r="8.8" fill="none" stroke="#ca8a04" stroke-width="1.6"/><path d="M16 9.8 l1.7 3.5 3.8 .5 -2.8 2.6 .7 3.8 -3.4 -1.8 -3.4 1.8 .7 -3.8 -2.8 -2.6 3.8 -.5z" fill="#facc15" stroke="#a16207" stroke-width=".8"/>` +
      `<path d="M7 11 a10 10 0 0 1 7 -5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>`,
    32,
    size,
  );

export const starSvg = (size = 32, on = true) =>
  svgDoc(
    `${rg("hs1", on ? ["#fef9c3", "#f59e0b"] : ["#f5f5f4", "#a8a29e"])}<path d="M16 3 l3.8 8 8.7 1.1 -6.4 6 1.7 8.6 -7.8 -4.3 -7.8 4.3 1.7 -8.6 -6.4 -6 8.7 -1.1z" fill="url(#hs1)" stroke="${on ? "#92400e" : "#78716c"}" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<path d="M12 10 l2.4 -4" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".85"/>`,
    32,
    size,
  );

export const boltSvg = (size = 32) =>
  svgDoc(
    `${rg("hb1", ["#7dd3fc", "#0369a1"])}<circle cx="16" cy="16" r="13.5" fill="url(#hb1)" stroke="#0c4a6e" stroke-width="1.5"/><path d="M18 5 L9 18 h6 l-2 9 9 -13 h-6z" fill="#fde047" stroke="#a16207" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="M7 11 a10 10 0 0 1 6 -5" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".7"/>`,
    32,
    size,
  );

export const giftSvg = (size = 32) =>
  svgDoc(
    `${lg("hg1", ["#fb7185", "#be123c"])}<rect x="5" y="14" width="22" height="15" rx="2.5" fill="url(#hg1)" stroke="#881337" stroke-width="1.4"/><rect x="3" y="10" width="26" height="6" rx="2" fill="#f43f5e" stroke="#881337" stroke-width="1.4"/>` +
      `<rect x="14" y="10" width="4.5" height="19" fill="#facc15" stroke="#a16207" stroke-width=".9"/><path d="M16 10 C10 10 7 5 10 4 C13 3 15 7 16 10 C17 7 19 3 22 4 C25 5 22 10 16 10Z" fill="#fde047" stroke="#a16207" stroke-width="1.1"/>` +
      `<path d="M7 17 v7" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>`,
    32,
    size,
  );

export const scrollSvg = (size = 32) =>
  svgDoc(
    `${lg("hq1", ["#fef3c7", "#e7c78f"])}<rect x="6" y="6" width="20" height="21" rx="2" fill="url(#hq1)" stroke="#78350f" stroke-width="1.3"/>` +
      `<rect x="4" y="3.5" width="24" height="5" rx="2.5" fill="#b45309" stroke="#78350f" stroke-width="1.2"/><rect x="4" y="24.5" width="24" height="5" rx="2.5" fill="#b45309" stroke="#78350f" stroke-width="1.2"/>` +
      `<path d="M12.6 13 a3.6 3.6 0 1 1 5 3.4 c-1 .5 -1.6 1.2 -1.6 2.4" stroke="#7c3aed" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="16" cy="21.6" r="1.4" fill="#7c3aed"/>`,
    32,
    size,
  );

/* ───────── Nội thất (thẻ cửa hàng) ───────── */

function shadeHex(c: string, f: number) {
  const n = parseInt(c.slice(1), 16);
  const ch = (s: number) => Math.min(255, Math.round(((n >> s) & 255) * f));
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`;
}

/** Khối isometric: gốc (ox, oy) là góc sau ở mặt đất, a theo trục x (phải-xuống), b theo trục y (trái-xuống), cao từ z0 tới z0+h */
function isoBox(ox: number, oy: number, a: number, b: number, z0: number, h: number, top: string, side: string) {
  const P = (x: number, y: number, z: number) => `${(ox + x - y).toFixed(1)},${(oy + (x + y) / 2 - z).toFixed(1)}`;
  const st = `stroke="${OUT}" stroke-opacity=".45" stroke-width=".9" stroke-linejoin="round"`;
  const z1 = z0 + h;
  return (
    `<polygon points="${P(0, b, z0)} ${P(a, b, z0)} ${P(a, b, z1)} ${P(0, b, z1)}" fill="${shadeHex(side, 0.86)}" ${st}/>` +
    `<polygon points="${P(a, 0, z0)} ${P(a, b, z0)} ${P(a, b, z1)} ${P(a, 0, z1)}" fill="${shadeHex(side, 0.66)}" ${st}/>` +
    `<polygon points="${P(0, 0, z1)} ${P(a, 0, z1)} ${P(a, b, z1)} ${P(0, b, z1)}" fill="${top}" ${st}/>`
  );
}


function polishFurnitureSvg(svg: string, def: FurnitureDef): string {
  const vb = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  const W = vb ? Number(vb[1]) : 64;
  const H = vb ? Number(vb[2]) : 64;
  const bgId = `bg${def.id.replace(/[^a-z0-9]/gi, "").slice(0, 12)}`;
  const backdrop =
    `<defs><radialGradient id="${bgId}" cx="50%" cy="48%" r="48%"><stop offset="0%" stop-color="${def.colors.top}" stop-opacity=".42"/><stop offset="70%" stop-color="${def.colors.accent}" stop-opacity=".14"/><stop offset="100%" stop-color="${def.colors.main}" stop-opacity="0"/></radialGradient></defs>` +
    `<ellipse cx="${W * 0.5}" cy="${H * 0.56}" rx="${W * 0.44}" ry="${H * 0.36}" fill="url(#${bgId})" pointer-events="none"/>`;

  let overlay = "";
  if (def.tier === "royal" || (def.gemPrice && def.gemPrice > 0)) {
    overlay += `<circle cx="${W * 0.5}" cy="${H * 0.52}" r="${W * 0.44}" fill="none" stroke="#facc15" stroke-width="1.4" stroke-dasharray="3.5 3" opacity=".8"/>`;
    overlay += `<path d="M${W * 0.84} ${H * 0.14} l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" fill="#fef08a" stroke="#ca8a04" stroke-width=".6"/>`;
    overlay += `<path d="M${W * 0.16} ${H * 0.22} l1.3 3.4 l3.4 1.3 l-3.4 1.3 l-1.3 3.4 l-1.3 -3.4 l-3.4 -1.3 l3.4 -1.3 z" fill="#38bdf8" opacity=".95"/>`;
  } else if (def.tier === "luxury") {
    overlay += `<path d="M${W * 0.84} ${H * 0.16} l1.7 4.2 l4.2 1.7 l-4.2 1.7 l-1.7 4.2 l-1.7 -4.2 l-4.2 -1.7 l4.2 -1.7 z" fill="#fde047" stroke="#b45309" stroke-width=".55"/>`;
  } else if (def.tier === "fine") {
    overlay += `<circle cx="${W * 0.84}" cy="${H * 0.18}" r="2.2" fill="#34d399" stroke="#ffffff" stroke-width=".7" opacity=".9"/>`;
  }

  const cx = W * 0.84;
  const cy = H * 0.82;
  switch (def.collection) {
    case "viet": overlay += `<ellipse cx="${cx}" cy="${cy}" rx="3.4" ry="4" fill="#f59e0b" stroke="#b91c1c" stroke-width=".8"/>`; break;
    case "jp": overlay += `<g><circle cx="${cx}" cy="${cy}" r="3.4" fill="#f9a8d4"/><circle cx="${cx}" cy="${cy}" r="1.2" fill="#be123c"/></g>`; break;
    case "kr": overlay += `<path d="M${cx} ${cy - 4} L${cx + 3.6} ${cy + 1} L${cx} ${cy + 3.4} L${cx - 3.6} ${cy + 1} Z" fill="#ea580c" stroke="#fef3c7" stroke-width=".7"/>`; break;
    case "cn": overlay += `<ellipse cx="${cx}" cy="${cy}" rx="3.5" ry="4" fill="#dc2626" stroke="#facc15" stroke-width=".85"/>`; break;
    case "thai": overlay += `<path d="M${cx} ${cy - 4.2} L${cx + 3.5} ${cy + 2.6} H${cx - 3.5} Z" fill="#eab308" stroke="#713f12" stroke-width=".7"/>`; break;
    case "eu": overlay += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="#4c1d95" stroke="#facc15" stroke-width=".9"/>`; break;
    case "med": overlay += `<path d="M${cx - 4} ${cy + 2} A4 4 0 0 1 ${cx + 4} ${cy + 2} Z" fill="#2563eb" stroke="#ffffff" stroke-width="1"/>`; break;
    case "us": overlay += `<path d="M${cx} ${cy - 4} l1.2 2.5 l2.7 .4 l-2 1.9 l.5 2.7 l-2.4 -1.3 l-2.4 1.3 l.5 -2.7 l-2 -1.9 l2.7 -.4 z" fill="#facc15" stroke="#be123c" stroke-width=".6"/>`; break;
    case "nordic": overlay += `<path d="M${cx} ${cy - 4} L${cx + 3.4} ${cy + 2.4} H${cx - 3.4} Z" fill="#15803d" stroke="#eef2f6" stroke-width=".7"/>`; break;
    case "egypt": overlay += `<path d="M${cx} ${cy - 4} L${cx + 4.2} ${cy + 2.8} H${cx - 4.2} Z" fill="#eab308" stroke="#0e7490" stroke-width=".8"/>`; break;
    case "tropical": overlay += `<circle cx="${cx}" cy="${cy}" r="3.4" fill="#fb923c" stroke="#fef08a" stroke-width="1"/>`; break;
    case "royal": overlay += `<path d="M${cx - 4.5} ${cy + 2.5} L${cx - 4} ${cy - 2} L${cx - 1.2} ${cy + 0.5} L${cx} ${cy - 3.2} L${cx + 1.2} ${cy + 0.5} L${cx + 4} ${cy - 2} L${cx + 4.5} ${cy + 2.5} Z" fill="#facc15" stroke="#854d0e" stroke-width=".7"/>`; break;
  }

  let out = svg.replace(/(<svg[^>]*>)/, `$1${backdrop}`);
  if (overlay) out = out.replace(/<\/svg>\s*$/, `<g pointer-events="none">${overlay}</g></svg>`);
  return out;
}

export function furnitureSvg(def: FurnitureDef, size = 64) {
  const { main, top, accent } = def.colors;
  const wide = Math.max(def.w, def.h) > 1;
  const A = wide ? 30 : 20;
  const B = wide ? 14 : 20;
  const ox = 32 - (A - B) / 2;
  const oy = 30 - (A + B) / 4 + 6;
  const ground = `<ellipse cx="32" cy="${oy + (A + B) / 2}" rx="${(A + B) * 0.62}" ry="${(A + B) * 0.2}" fill="${OUT}" opacity=".14"/>`;
  let body = "";
  switch (def.style) {
    case "stove":
    case "stove_pro":
      body =
        isoBox(ox, oy, A, B, 0, 18, top, main) +
        `<ellipse cx="${ox + 4}" cy="${oy + 2}" rx="4" ry="2" fill="#1c1917"/><ellipse cx="${ox + 10}" cy="${oy + 5}" rx="4" ry="2" fill="#1c1917"/>` +
        `<path d="M${ox + 2} ${oy - 1} q2 -5 4 0" fill="#f97316"/>`;
      break;
    case "counter":
      body = isoBox(ox, oy, A, B, 0, 15, top, main) + `<ellipse cx="${ox + 2}" cy="${oy + 3}" rx="5" ry="2.2" fill="#fff" stroke="${OUT}" stroke-opacity=".3"/>`;
      break;
    case "table_square":
    case "table_long":
      body = [
        [2, 2],
        [A - 4, 2],
        [2, B - 4],
        [A - 4, B - 4],
      ]
        .map(([x, y]) => isoBox(ox + x - y, oy + (x + y) / 2, 2, 2, 0, 12, main, main))
        .join("") + isoBox(ox, oy, A, B, 12, 3, top, main);
      break;
    case "table_round":
      body = isoBox(ox + (A - B) / 2 - 1, oy + (A + B) / 4 - 1, 3, 3, 0, 12, main, main) + `<ellipse cx="32" cy="${oy + (A + B) / 4 - 10}" rx="17" ry="8.5" fill="${shadeHex(top, 0.8)}" stroke="${OUT}" stroke-opacity=".45"/><ellipse cx="32" cy="${oy + (A + B) / 4 - 12}" rx="17" ry="8.5" fill="${top}" stroke="${OUT}" stroke-opacity=".45"/>`;
      break;
    case "chair":
    case "chair_cushion":
    case "chair_vip":
      body =
        [
          [1, 1],
          [11, 1],
          [1, 11],
          [11, 11],
        ]
          .map(([x, y]) => isoBox(ox + x - y + 2, oy + (x + y) / 2 + 2, 1.6, 1.6, 0, 9, main, main))
          .join("") +
        isoBox(ox + 2, oy + 2, 14, 14, 9, 3, top, main) +
        isoBox(ox + 2, oy + 2, 14, 2.5, 12, def.style === "chair_vip" ? 18 : 14, top, main);
      break;
    case "trash":
      body = isoBox(ox, oy, A, B, 0, 15, "#e7e5e4", main) + `<ellipse cx="32" cy="${oy + (A + B) / 4 - 15}" rx="8" ry="4" fill="#93c5fd"/><path d="M${ox} ${oy - 15} v-9 h6" stroke="#78716c" stroke-width="2" fill="none"/>`;
      break;
    case "plant":
      body =
        isoBox(ox + 4, oy + 4, 12, 12, 0, 10, shadeHex(main, 0.6), main) +
        [
          [32, 18, 9],
          [25, 22, 7],
          [39, 22, 7],
          [32, 11, 6],
        ]
          .map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 ? accent : top}" stroke="${OUT}" stroke-opacity=".35"/>`)
          .join("");
      break;
    case "lamp":
    case "lantern":
      body =
        `<ellipse cx="32" cy="${oy + 20}" rx="7" ry="3" fill="${main}"/><path d="M32 ${oy + 20} V12" stroke="${main}" stroke-width="2.4"/>` +
        (def.style === "lantern"
          ? `<circle cx="38" cy="20" r="11" fill="${accent}" opacity=".25"/><path d="M32 12 h6" stroke="${main}" stroke-width="2"/><ellipse cx="38" cy="22" rx="6" ry="8" fill="${top}" stroke="${OUT}" stroke-opacity=".45"/><rect x="35" y="13" width="6" height="2" fill="${accent}"/><rect x="35" y="29" width="6" height="2" fill="${accent}"/>`
          : `<circle cx="32" cy="14" r="12" fill="${accent}" opacity=".2"/><path d="M23 16 h18 l-4 -10 h-10z" fill="${top}" stroke="${OUT}" stroke-opacity=".45"/>`);
      break;
    case "painting":
      body = `<polygon points="14,14 46,22 46,46 14,38" fill="${main}" stroke="${OUT}" stroke-opacity=".5"/><polygon points="18,19 42,25 42,42 18,36" fill="${top}"/><polygon points="18,36 26,28 32,32 42,26 42,42" fill="${accent}"/><circle cx="35" cy="26" r="2.4" fill="#fde047"/>`;
      break;
    case "toilet":
      body = isoBox(ox, oy, A, B, 0, 34, top, main) + `<polygon points="${ox - 14},${oy + 13} ${ox - 6},${oy + 17} ${ox - 6},${oy - 9} ${ox - 14},${oy - 13}" fill="${top}" stroke="${accent}"/><circle cx="${ox - 8}" cy="${oy + 3}" r="1" fill="#fde047"/>`;
      break;
    case "lounge":
      body = isoBox(ox, oy, A, B, 0, 8, shadeHex(main, 0.85), accent) + isoBox(ox, oy, A, B, 8, 4, top, main) + isoBox(ox, oy, A, 4, 12, 10, top, main);
      break;
    case "mat":
      body = isoBox(ox, oy, A, B, 0, 1.5, main, main) + `<path d="M32 ${oy + 6} l2 4 4.5 .6 -3.3 3 .8 4.4 -4 -2.2 -4 2.2 .8 -4.4 -3.3 -3 4.5 -.6z" fill="${top}"/>`;
      break;
    case "jukebox":
      body =
        isoBox(ox + 2, oy + 2, 16, 16, 0, 22, top, main) +
        `<ellipse cx="${ox + 2 - 8 + 16}" cy="${oy + 2 + 8 - 24}" rx="9" ry="6" fill="${top}" stroke="${OUT}" stroke-opacity=".45"/><path d="M44 10 v8 a2 2 0 1 1 -1 -1.8 V10 z M50 6 v8 a2 2 0 1 1 -1 -1.8 V6 z" fill="${accent}"/>`;
      break;
    case "aquarium":
      body = isoBox(ox, oy, A, B, 0, 9, main, main) + isoBox(ox, oy, A, B, 9, 15, top, top).replace(/fill="/g, 'fill-opacity=".6" fill="') + `<ellipse cx="30" cy="${oy + 3}" rx="3" ry="1.8" fill="${accent}"/><ellipse cx="38" cy="${oy}" rx="2.6" ry="1.5" fill="#fde047"/>`;
      break;
    case "door":
      body = `<polygon points="20,54 44,46 44,12 20,20" fill="${main}" stroke="${OUT}" stroke-opacity=".5"/><polygon points="23,50 41,44 41,16 23,22" fill="${top}"/><circle cx="38" cy="32" r="1.6" fill="${accent}"/>`;
      break;
    case "trophy":
      body =
        isoBox(ox + 4, oy + 4, 12, 12, 0, 9, shadeHex(main, 1.2), main) +
        `<rect x="27" y="${oy - 10}" width="10" height="4" rx="1" fill="${shadeHex(top, 0.8)}" stroke="${OUT}" stroke-opacity=".45"/><rect x="31" y="${oy - 16}" width="2.4" height="6" fill="${shadeHex(top, 0.85)}"/>` +
        `<path d="M24 ${oy - 30} h16 l-3 13 h-10z" fill="${top}" stroke="${OUT}" stroke-opacity=".5"/><path d="M24 ${oy - 28} q-6 2 1 9 M40 ${oy - 28} q6 2 -1 9" stroke="${shadeHex(top, 0.85)}" stroke-width="2" fill="none"/><ellipse cx="32" cy="${oy - 30}" rx="8" ry="2" fill="${accent}"/><path d="M32 ${oy - 27} l1.3 2.6 2.8 .4 -2 2 .5 2.8 -2.6 -1.4 -2.6 1.4 .5 -2.8 -2 -2 2.8 -.4z" fill="#fff" opacity=".85"/>`;
      break;
    case "fountain":
      body =
        isoBox(ox, oy, A, B, 0, 7, main, main) +
        `<ellipse cx="32" cy="${oy + (A + B) / 4 - 7}" rx="${(A + B) * 0.42}" ry="${(A + B) * 0.18}" fill="${accent}" opacity=".85"/>` +
        `<rect x="30" y="${oy - 16}" width="4" height="14" fill="${top}" stroke="${OUT}" stroke-opacity=".4"/><ellipse cx="32" cy="${oy - 16}" rx="10" ry="4" fill="${accent}" stroke="${OUT}" stroke-opacity=".4"/><path d="M32 ${oy - 18} v-8 M32 ${oy - 26} q-7 2 -9 9 M32 ${oy - 26} q7 2 9 9" stroke="${top}" stroke-width="1.6" fill="none"/>`;
      break;
    case "peach_tree":
      body =
        isoBox(ox + 4, oy + 4, 12, 12, 0, 9, "#facc15", "#b91c1c") +
        `<path d="M32 ${oy - 4} q-4 -12 -1 -22 M31 ${oy - 14} q7 -5 10 -13 M31 ${oy - 22} q-7 -4 -9 -10" stroke="${main}" stroke-width="2.2" fill="none"/>` +
        [
          [22, 10], [28, 6], [36, 8], [42, 12], [26, 16], [40, 20], [33, 14], [21, 20],
        ]
          .map(([x, y], i) => `<circle cx="${x}" cy="${y + oy - 40}" r="3.2" fill="${i % 2 ? accent : top}"/>`)
          .join("") +
        `<rect x="36" y="${oy - 14}" width="4" height="5" rx="1" fill="#dc2626" stroke="#facc15" stroke-width=".7"/>`;
      break;
    case "stair":
      body =
        isoBox(ox, oy, A, B, 0, 6, top, main) +
        isoBox(ox, oy, A * 0.72, B, 6, 6, top, main) +
        isoBox(ox, oy, A * 0.44, B, 12, 6, top, main) +
        isoBox(ox, oy, A * 0.2, B, 18, 6, top, main) +
        `<path d="M18 38 L38 14" stroke="${accent}" stroke-width="2.4" stroke-linecap="round"/>`;
      break;
    case "divider":
      body = isoBox(ox + 2, oy + 6, 18, 4, 0, 26, top, main) + `<path d="M24 22 v16 M32 25 v16 M40 28 v16" stroke="${main}" stroke-width="1.2"/>`;
      break;
    case "fence":
      body = isoBox(ox, oy + 6, 20, 4, 0, 12, top, main) + `<path d="M22 33 h20 M22 39 h20" stroke="${accent}" stroke-width="1.4"/>`;
      break;
    case "pillar":
      body = isoBox(ox + 3, oy + 3, 14, 14, 0, 5, top, main) + isoBox(ox + 5, oy + 5, 10, 10, 5, 24, top, main) + isoBox(ox + 3, oy + 3, 14, 14, 29, 4, top, main);
      break;
    case "bookshelf":
      body =
        isoBox(ox, oy, A, B, 0, 28, top, main) +
        `<rect x="20" y="24" width="4" height="8" fill="#ef4444"/><rect x="25" y="25" width="4" height="7" fill="#3b82f6"/><rect x="30" y="24" width="4" height="8" fill="#22c55e"/><rect x="35" y="26" width="4" height="6" fill="#facc15"/>`;
      break;
    case "fireplace":
      body =
        isoBox(ox, oy, A, B, 0, 24, top, main) +
        `<path d="M26 42 a6 8 0 0 1 12 0 z" fill="#1c1917"/><path d="M29 42 q3 -8 6 0 q-3 -3 -6 0z" fill="${accent}"/>`;
      break;
    case "fridge":
      body =
        isoBox(ox + 1, oy + 1, 18, 18, 0, 28, top, main) +
        `<rect x="24" y="20" width="12" height="16" rx="1.5" fill="${top}" stroke="${OUT}" stroke-opacity=".4"/><circle cx="28" cy="26" r="2" fill="#ef4444"/><circle cx="33" cy="28" r="2" fill="#22c55e"/><circle cx="29" cy="32" r="2" fill="#f59e0b"/>`;
      break;
    case "sofa_booth":
      body = isoBox(ox + 1, oy + 1, 18, 18, 0, 12, top, main) + isoBox(ox + 1, oy + 1, 18, 5, 12, 16, top, main);
      break;
    case "hedge":
      body = isoBox(ox + 1, oy + 1, 18, 18, 0, 18, top, main) + `<circle cx="26" cy="24" r="4" fill="${top}"/><circle cx="35" cy="22" r="4.5" fill="${top}"/><circle cx="31" cy="28" r="4" fill="${accent}"/>`;
      break;
    case "palm":
      body =
        isoBox(ox + 4, oy + 4, 12, 12, 0, 10, shadeHex(main, 0.7), main) +
        `<path d="M32 34 V16" stroke="#78350f" stroke-width="3"/><path d="M32 16 Q20 10 14 20 M32 16 Q44 10 50 20 M32 16 Q22 4 18 10 M32 16 Q42 4 46 10" stroke="${top}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      break;
    case "stage_vip":
      body = `<ellipse cx="32" cy="${oy + 12}" rx="22" ry="11" fill="${shadeHex(main, 0.7)}"/><ellipse cx="32" cy="${oy + 9}" rx="22" ry="11" fill="${main}" stroke="${OUT}" stroke-opacity=".45"/><ellipse cx="32" cy="${oy + 8}" rx="18" ry="9" fill="${top}"/><path d="M32 ${oy + 2} l2 4 4.5 .6 -3.3 3 .8 4.4 -4 -2.2 -4 2.2 .8 -4.4 -3.3 -3 4.5 -.6z" fill="${accent}"/>`;
      break;
  }
  return polishFurnitureSvg(svgDoc(ground + body, 64, size), def);
}

/** Đồ uống hồi sức cho nhân viên: ly cao, ống hút, màu theo đồ uống */
export function drinkSvg(color: string, size = 48) {
  const body =
    `<ellipse cx="32" cy="56" rx="14" ry="3.5" fill="${OUT}" opacity=".14"/>` +
    `<path d="M20 16 h24 l-3 38 a3 3 0 0 1 -3 2.6 h-12 a3 3 0 0 1 -3 -2.6z" fill="#fff" fill-opacity=".85" stroke="${OUT}" stroke-opacity=".5" stroke-width="1.4"/>` +
    `<path d="M22 26 h20 l-2.3 27 a2 2 0 0 1 -2 1.8 h-11.4 a2 2 0 0 1 -2 -1.8z" fill="${color}"/>` +
    `<rect x="25" y="30" width="5" height="5" rx="1" fill="#fff" opacity=".55"/><rect x="33" y="36" width="5" height="5" rx="1" fill="#fff" opacity=".45"/>` +
    `<path d="M36 26 L42 6 h5" stroke="#f43f5e" stroke-width="2.6" fill="none" stroke-linecap="round"/>` +
    `<path d="M23 18 v30" stroke="#fff" stroke-width="2" opacity=".7"/>`;
  return svgDoc(body, 64, size);
}
