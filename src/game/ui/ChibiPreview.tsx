import type { HatStyle, Outfit, StaffRole } from "../data/types";
import { defaultHairStyle, staffBase } from "../engine/look";

/**
 * Ảnh xem trước nhân viên bằng SVG, cùng hình khối với Chibi trên canvas (characterRenderer.ts):
 * gốc tọa độ ở chân, đầu ở y = -32. Dùng trong danh sách nhân viên và bảng tuỳ chỉnh.
 */

const OUT = "#3f2e21";
const line = { stroke: OUT, strokeOpacity: 0.6, strokeWidth: 1.2 } as const;

function mix(c: string, f: number) {
  const n = parseInt(c.replace("#", ""), 16);
  const ch = (v: number) => Math.min(255, Math.round(v * f));
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

function Eyes({ style }: { style: Outfit["eyeStyle"] }) {
  const k = "#1c1917";
  switch (style) {
    case "happy":
      return (
        <g fill="none" stroke={k} strokeWidth="1.3" strokeLinecap="round">
          <path d="M-1.6 .6 Q0 -1.6 1.6 .6" />
          <path d="M3.4 .6 Q5 -1.6 6.6 .6" />
        </g>
      );
    case "wink":
      return (
        <g>
          <ellipse rx="1.4" ry="1.9" fill={k} />
          <circle cx=".4" cy="-.7" r=".55" fill="#fff" />
          <path d="M3.4 0 H6.6" stroke={k} strokeWidth="1.3" strokeLinecap="round" />
        </g>
      );
    case "lash":
      return (
        <g>
          {[0, 5].map((x) => (
            <g key={x}>
              <ellipse cx={x} rx="1.35" ry="1.9" fill={k} />
              <circle cx={x + 0.4} cy="-.7" r=".5" fill="#fff" />
              <path d={`M${x + 1.2} -1.2 L${x + 2.8} -2.4`} stroke={k} strokeWidth=".9" />
            </g>
          ))}
        </g>
      );
    default:
      return (
        <g>
          <ellipse rx="1.4" ry="1.9" fill={k} />
          <ellipse cx="5" rx="1.3" ry="1.8" fill={k} />
          <circle cx=".4" cy="-.7" r=".55" fill="#fff" />
          <circle cx="5.4" cy="-.7" r=".5" fill="#fff" />
        </g>
      );
  }
}

function Hat({ hat, color }: { hat: HatStyle; color: string }) {
  switch (hat) {
    case "chef":
      return (
        <g {...line}>
          <rect x="-9" y="-14" width="18" height="6" rx="2" fill="#f5f5f4" />
          <circle cx="-6" cy="-18" r="5.5" fill="#fff" />
          <circle cx="6" cy="-18" r="5.5" fill="#fff" />
          <circle cy="-21" r="7" fill="#fff" />
          <rect x="-8.4" y="-15" width="16.8" height="3" fill="#fff" stroke="none" />
        </g>
      );
    case "cap":
      return (
        <g>
          <ellipse cy="-8" rx="11" ry="6.5" fill={color} {...line} />
          <rect x="-11" y="-8" width="22" height="3" fill={color} />
          <ellipse cx="9" cy="-5" rx="7" ry="2.4" fill={mix(color, 0.8)} {...line} />
        </g>
      );
    case "bandana":
      return (
        <g>
          <ellipse cy="-7" rx="11.5" ry="6.5" fill={color} {...line} />
          <rect x="-11.5" y="-7" width="23" height="3" fill={color} />
          <path d="M-10 -4 L-16 1 L-14 3 L-9 -1Z" fill={mix(color, 0.85)} {...line} />
        </g>
      );
    case "beret":
      return (
        <g>
          <ellipse cx="-1" cy="-9" rx="12" ry="5" fill={color} {...line} />
          <circle cx="-1" cy="-14" r="1.5" fill={mix(color, 0.7)} />
        </g>
      );
    case "nonla":
      return (
        <g>
          <path d="M-17 -5 H17 L0 -24Z" fill="#fef3c7" stroke="#b08a4b" strokeWidth="1.2" />
          <path d="M-13 -9 H13 M-8.5 -14 H8.5 M-4 -19 H4" stroke="#d6b26b" strokeWidth=".7" />
        </g>
      );
    default:
      return null;
  }
}

export function ChibiPreview({ id, role, outfit, className = "size-20" }: { id: string; role: StaffRole; outfit: Outfit; className?: string }) {
  const base = staffBase(id);
  const skin = outfit.skinTone ?? base.skin;
  const hairC = outfit.hairColor ?? base.hair;
  const hair = outfit.hairStyle ?? defaultHairStyle(id, role);
  const c = outfit.color;
  const shirt = outfit.shirt === "apron" || outfit.shirt === "vest" ? "#fafaf9" : c;
  const apron = outfit.apronColor ?? c;
  const long = outfit.shirt === "aodai";
  let hat = outfit.hat;
  if (role === "CLEANER" && hat === "none") hat = "bandana";
  return (
    <svg viewBox="-22 -62 44 68" className={className} aria-hidden>
      <ellipse rx="11" ry="4.5" fill="#000" opacity=".18" />
      {[-5, 1].map((x) => (
        <g key={x}>
          <rect x={x} y="-9" width="4.5" height="8" rx="2" fill="#3f3a36" {...line} />
          <rect x={x - 0.6} y="-2.4" width="5.8" height="3" rx="1.5" fill={OUT} />
        </g>
      ))}
      <rect x="-8" y="-22" width="16" height={long ? 19 : 15} rx="7" fill={shirt} {...line} />
      <rect x="-11" y="-20" width="4.4" height="9" rx="2.2" fill={mix(shirt, 0.9)} {...line} />
      <circle cx="-8.8" cy="-10.6" r="2.4" fill={skin} {...line} />
      {outfit.shirt === "apron" && <rect x="-6" y="-18" width="12" height="14" rx="3" fill={apron} {...line} />}
      {outfit.shirt === "vest" && (
        <g fill={c}>
          <path d="M-8 -21 H-2 L-1 -8 H-8Z" />
          <path d="M8 -21 H2 L1 -8 H8Z" />
        </g>
      )}
      {outfit.shirt === "aodai" && <path d="M-7 -10 H7 L9 -3 H-9Z" fill={mix(c, 0.85)} {...line} />}
      {role === "WAITER" && outfit.shirt !== "apron" && <rect x="-6.5" y="-14" width="13" height="11" rx="2.5" fill={outfit.apronColor ?? "#fff"} {...line} />}
      {role === "WAITER" && <path d="M-4.5 -22.5 L0 -20.5 L-4.5 -18.5Z M4.5 -22.5 L0 -20.5 L4.5 -18.5Z" fill="#111827" />}
      {role === "CHEF" && <path d="M-5 -22 H5 L0 -17Z" fill="#dc2626" {...line} />}
      {role === "ENTERTAINER" && <circle cy="-20" r="2" fill="#fde047" {...line} />}
      <g transform="translate(9 -19)">
        <rect x="-2.2" y="-1" width="4.4" height="10" rx="2.2" fill={mix(shirt, 0.9)} {...line} />
        <circle cy="9.6" r="2.4" fill={skin} {...line} />
      </g>
      <g transform="translate(0 -32)">
        {(hair === "bob" || hair === "curly") && <rect x="-12" y="-12" width="24" height="15" rx="7" fill={hairC} />}
        {hair === "pony" && <ellipse cx="-11" cy="-2" rx="4" ry="7" fill={hairC} {...line} />}
        {hair === "bun" && <circle cx="-8" cy="-12" r="4.6" fill={hairC} {...line} />}
        <circle r="11" fill={skin} {...line} />
        <ellipse cx="2.5" cy="4" rx="2.6" ry="1.5" fill="#fb7185" opacity=".55" />
        <ellipse cx="8.6" cy="3.8" rx="1.8" ry="1.4" fill="#fb7185" opacity=".5" />
        <path d="M4.6 5.2 Q6 6.8 7.4 5.2" fill="none" stroke={OUT} strokeWidth="1.1" />
        {hair === "short" && <path d="M-11 -2 L-10 -9 L-4 -12 L4 -12 L10 -8 L11 -3 L6 -6 L0 -5 L-6 -4Z" fill={hairC} {...line} />}
        {hair === "bob" && <path d="M-12 3 L-11 -8 L-4 -12 L5 -12 L11 -7 L11 -2 L4 -6 L-3 -5 L-8 -2 L-8 3Z" fill={hairC} {...line} />}
        {(hair === "pony" || hair === "bun") && <path d="M-11 -1 L-9 -9 L-2 -12 L6 -11 L11 -6 L11 -2 L5 -7 L-2 -6 L-7 -3Z" fill={hairC} {...line} />}
        {hair === "spiky" && <path d="M-11 -1 L-12 -8 L-8 -9 L-7 -14 L-3 -10 L0 -15 L3 -10 L7 -13 L7 -8 L11 -7 L11 -2 L5 -6 L-1 -5 L-7 -3Z" fill={hairC} {...line} />}
        {hair === "curly" &&
          [
            [-8, -7, 5],
            [-3, -10, 5],
            [3, -10, 5],
            [8, -7, 4.5],
            [-11, -1, 3.5],
          ].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={hairC} {...line} />)}
        <g transform="translate(3.4 .6)">
          <Eyes style={outfit.eyeStyle} />
        </g>
        <Hat hat={hat} color={c} />
      </g>
    </svg>
  );
}
