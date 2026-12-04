import type { CSSProperties, ReactNode } from "react";
import "./europe.css";

/**
 * Đồ dùng chung cho phong cách châu Âu (màn mở seal/vellum, bố cục atelier).
 *
 * Con dấu sáp được "dựng" như ảnh 3D ngay trong SVG filter:
 *  1. Vẽ ba lớp vào ba kênh màu (cộng nhau nhờ mix-blend-mode: screen):
 *     R = vũng sáp (mép loang bằng feDisplacementMap), G = mặt ấn tròn, B = hoa văn khắc trên con dấu.
 *  2. Tách từng kênh thành bản đồ độ cao: vũng sáp phồng mép tròn, sáp bị ép trồi thành vành quanh mặt ấn,
 *     mặt ấn lõm xuống, hoa văn nổi lên, thêm gợn sáp nhỏ.
 *  3. Chiếu đèn khuếch tán + đèn phản chiếu (feDiffuseLighting / feSpecularLighting) lên bản đồ độ cao,
 *     nhân với màu sáp (--seal), cắt theo vũng sáp và đổ bóng xuống giấy.
 * Không dùng hook nên dùng được ở cả server lẫn client component.
 */

export type SealDesign = "monogram" | "rose" | "laurel" | "heart" | "botanical";
export type SealFinish = "matte" | "pearl" | "metallic";

export const SEAL_DESIGN_LABEL: Record<SealDesign, string> = {
  monogram: "Chữ lồng",
  rose: "Hoa hồng",
  laurel: "Vòng nguyệt quế",
  heart: "Trái tim",
  botanical: "Nhành lá",
};

export function initials(groomName: string, brideName: string) {
  const first = (n: string) => [...(n.trim().split(/\s+/).pop() ?? "")][0]?.toUpperCase() ?? "";
  return [first(groomName), first(brideName)] as const;
}

/** Độ bóng theo chất sáp */
const FINISH: Record<SealFinish, { spec: number; exp: number; add: number; diffuse: number }> = {
  matte: { spec: 0.55, exp: 26, add: 0.35, diffuse: 1.12 },
  pearl: { spec: 1.05, exp: 20, add: 0.5, diffuse: 1.1 },
  metallic: { spec: 1.15, exp: 15, add: 0.42, diffuse: 1.0 },
};

const B = "#0000ff";
const C = 120; // tâm

/** Làm tròn 2 chữ số: sin/cos ở server (Node) và trình duyệt lệch nhau ở chữ số cuối, gây lỗi hydration */
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Cung tròn tâm (cx, cy) bán kính r, từ góc start quét sweep độ */
function arc(cx: number, cy: number, r: number, start: number, sweep: number) {
  const p = (deg: number) => `${(cx + r * Math.cos((deg * Math.PI) / 180)).toFixed(2)} ${(cy + r * Math.sin((deg * Math.PI) / 180)).toFixed(2)}`;
  return `M ${p(start)} A ${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${p(start + sweep)}`;
}

/** Cánh hồng: [bán kính, lệch x, lệch y, góc bắt đầu, góc quét] từ nụ ra ngoài */
const ROSE_PETALS: [number, number, number, number, number][] = [
  [4, 0, 0, 30, 260],
  [9, 2.5, -1.5, 150, 170],
  [10, -2.5, 2, 330, 160],
  [16, 3, 2, 60, 140],
  [17, -3, -2, 200, 150],
  [24, 2, -3, 280, 120],
  [24, -3, 3, 100, 130],
  [31, 0, 2, 10, 110],
  [31, 1, -2, 180, 120],
];

/** Vòng hạt nhỏ quanh mép mặt ấn */
function Beads({ r, n, size }: { r: number; n: number; size: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return <circle key={i} cx={r2(C + r * Math.cos(a))} cy={r2(C + r * Math.sin(a))} r={size} fill={B} />;
      })}
    </>
  );
}

/** Lá nhỏ đặt dọc một cung tròn (vòng nguyệt quế) */
function LeafArc({ r, from, to, n, flip }: { r: number; from: number; to: number; n: number; flip?: boolean }) {
  return (
    <>
      <path
        d={`M ${r2(C + r * Math.cos((from * Math.PI) / 180))} ${r2(C + r * Math.sin((from * Math.PI) / 180))} A ${r} ${r} 0 0 ${flip ? 0 : 1} ${r2(C + r * Math.cos((to * Math.PI) / 180))} ${r2(C + r * Math.sin((to * Math.PI) / 180))}`}
        stroke={B}
        strokeWidth="1.6"
        fill="none"
      />
      {Array.from({ length: n }, (_, i) => {
        const deg = from + ((to - from) * (i + 0.5)) / n;
        const a = (deg * Math.PI) / 180;
        const x = r2(C + r * Math.cos(a));
        const y = r2(C + r * Math.sin(a));
        const tangent = deg + (flip ? -90 : 90);
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${tangent})`}>
            <ellipse cx="-3" cy="-5" rx="2.6" ry="6.5" transform="rotate(-35)" fill={B} />
            <ellipse cx="3" cy="-5" rx="2.6" ry="6.5" transform="rotate(35)" fill={B} />
          </g>
        );
      })}
    </>
  );
}

function Monogram({ g, b, font, size = 46, y = C }: { g: string; b: string; font: string; size?: number; y?: number }) {
  return (
    <text x={C} y={y} textAnchor="middle" dominantBaseline="central" className={font} fill={B} style={{ fontSize: size, fontWeight: 600 }}>
      {g}
      <tspan style={{ fontSize: size * 0.5, fontStyle: "italic", fontWeight: 400 }} dx={size * 0.04} dy={-size * 0.04}>
        &amp;
      </tspan>
      <tspan dx={size * 0.04} dy={size * 0.04}>
        {b}
      </tspan>
    </text>
  );
}

/** Hoa văn khắc trên mặt con dấu (vẽ vào kênh B) */
function Design({ design, g, b, font }: { design: SealDesign; g: string; b: string; font: string }) {
  const ring = <circle cx={C} cy={C} r="52" stroke={B} strokeWidth="2.2" fill="none" />;
  switch (design) {
    case "rose":
      return (
        <>
          {ring}
          <Beads r={47} n={36} size={1.1} />
          {/* Hoa hồng nhìn từ trên xuống: các cánh là cung tròn lệch tâm, quấn dần ra ngoài */}
          <g stroke={B} fill="none" strokeLinecap="round" strokeWidth="3.4">
            {ROSE_PETALS.map(([r, dx, dy, start, sweep], i) => (
              <path key={i} d={arc(C + dx, C + dy, r, start, sweep)} />
            ))}
          </g>
          {/* ba lá quanh hoa */}
          <g fill={B}>
            {[200, 320, 85].map((deg) => (
              <g key={deg} transform={`rotate(${deg} ${C} ${C}) translate(${C + 40} ${C})`}>
                <path d="M -5 0 Q 4 -7 12 0 Q 4 7 -5 0 Z" />
              </g>
            ))}
          </g>
        </>
      );
    case "laurel":
      return (
        <>
          <LeafArc r={44} from={105} to={235} n={7} />
          <LeafArc r={44} from={75} to={-55} n={7} flip />
          <Monogram g={g} b={b} font={font} size={40} />
        </>
      );
    case "heart":
      return (
        <>
          {ring}
          <Beads r={47} n={30} size={1.3} />
          {/* trái tim nổi ở giữa, chữ đầu tên hai bên */}
          <path d="M120 140 C 104 129 99 120 101 112 C 103 104 114 102 120 110 C 126 102 137 104 139 112 C 141 120 136 129 120 140 Z" fill={B} />
          <path d="M120 152 C 96 136 88 122 91 110" stroke={B} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M120 152 C 144 136 152 122 149 110" stroke={B} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <text x={C} y={90} textAnchor="middle" dominantBaseline="central" className={font} fill={B} style={{ fontSize: 24, fontWeight: 600 }}>
            {g}
            <tspan style={{ fontStyle: "italic", fontWeight: 400, fontSize: 15 }} dx="2">
              &amp;
            </tspan>
            <tspan dx="2">{b}</tspan>
          </text>
        </>
      );
    case "botanical":
      return (
        <>
          {ring}
          {/* Nhành lá cong + chùm quả nhỏ, không chữ (kiểu dấu thực vật) */}
          <g fill={B}>
            <path d="M104 160 C 108 136 116 110 138 80" stroke={B} strokeWidth="2.6" fill="none" strokeLinecap="round" />
            {/* lá mọc so le hai bên cuống, nhỏ dần về ngọn */}
            {[0.12, 0.27, 0.42, 0.57, 0.72].flatMap((t, i) => {
              const x = 104 + (138 - 104) * t;
              const y = 160 + (80 - 160) * t;
              const s = 1 - i * 0.1;
              return [
                <path key={`l${i}`} d="M 0 0 Q 8 -7 20 -2 Q 9 5 0 0 Z" transform={`translate(${x} ${y}) rotate(${-150 + i * 4}) scale(${s})`} />,
                <path key={`r${i}`} d="M 0 0 Q 8 -7 20 -2 Q 9 5 0 0 Z" transform={`translate(${x + 3} ${y - 6}) rotate(${-20 - i * 4}) scale(${s})`} />,
              ];
            })}
            <path d="M 0 0 Q 6 -8 16 -9 Q 10 -1 0 0 Z" transform="translate(138 80) rotate(-30)" />
            {[
              [92, 104],
              [86, 112],
              [96, 114],
              [148, 128],
              [154, 136],
              [145, 139],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="3.2" />
            ))}
          </g>
        </>
      );
    default:
      return (
        <>
          {ring}
          <Beads r={46} n={40} size={1.15} />
          <circle cx={C} cy={C} r="41" stroke={B} strokeWidth="1.2" fill="none" />
          <Monogram g={g} b={b} font={font} />
        </>
      );
  }
}

/**
 * Con dấu sáp. `id`: tiền tố id duy nhất trong trang (mỗi con dấu có filter riêng).
 * Màu lấy từ biến CSS --seal (Invitation đặt từ template.seal, mặc định accent).
 */
export function WaxSeal({
  id,
  groomName,
  brideName,
  font,
  design = "monogram",
  finish = "pearl",
  className = "",
  style,
}: {
  id: string;
  groomName: string;
  brideName: string;
  /** className font của chữ lồng */
  font: string;
  design?: SealDesign;
  finish?: SealFinish;
  className?: string;
  style?: CSSProperties;
}) {
  const [g, b] = initials(groomName, brideName);
  const f = FINISH[finish];
  const u = (s: string) => `url(#${id}-${s})`;
  const alpha = (row: string) => `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${row} 0`;
  return (
    <svg viewBox="0 0 240 240" className={`overflow-visible ${className}`} style={style} aria-hidden>
      <defs>
        <filter id={`${id}-edge`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="9" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="20" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter
          id={`${id}-wax`}
          filterUnits="userSpaceOnUse"
          x="-20"
          y="-20"
          width="280"
          height="290"
          colorInterpolationFilters="sRGB"
        >
          {/* 1. Tách kênh thành các lớp độ cao */}
          <feColorMatrix in="SourceGraphic" type="matrix" values={alpha("1 0 0 0")} result="P0" />
          {/* Mép sáp mềm: làm mờ rồi nén lại để bỏ răng cưa của vết loang */}
          <feGaussianBlur in="P0" stdDeviation="1.6" result="P1" />
          <feComponentTransfer in="P1" result="P">
            <feFuncA type="linear" slope="2.6" intercept="-0.8" />
          </feComponentTransfer>
          <feColorMatrix in="SourceGraphic" type="matrix" values={alpha("0 1 0 0")} result="D" />
          <feColorMatrix in="SourceGraphic" type="matrix" values={alpha("0 0 1 0")} result="S" />
          <feGaussianBlur in="P" stdDeviation="6" result="Pb" />
          <feMorphology in="D" operator="dilate" radius="8" result="Dd" />
          <feGaussianBlur in="Dd" stdDeviation="5" result="Ddb" />
          <feGaussianBlur in="D" stdDeviation="1.8" result="Db" />
          <feGaussianBlur in="S" stdDeviation="1.4" result="Sb" />
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="N" />
          <feColorMatrix in="N" type="matrix" values={alpha("1 0 0 0")} result="Na" />
          {/* 2. Độ cao = vũng sáp + vành ép trồi − mặt ấn lõm + hoa văn nổi + gợn sáp */}
          <feComposite in="Pb" in2="Ddb" operator="arithmetic" k2="0.55" k3="0.24" result="h1" />
          <feComposite in="h1" in2="Db" operator="arithmetic" k2="1" k3="-0.4" result="h2" />
          <feComposite in="h2" in2="Sb" operator="arithmetic" k2="1" k3="0.26" result="h3" />
          <feComposite in="h3" in2="Na" operator="arithmetic" k2="1" k3="0.03" result="H" />
          {/* 3. Chiếu sáng */}
          <feDiffuseLighting in="H" surfaceScale="8" diffuseConstant={f.diffuse} lightingColor="#fff" result="diff">
            <feDistantLight azimuth="235" elevation="50" />
          </feDiffuseLighting>
          <feSpecularLighting in="H" surfaceScale="8" specularConstant={f.spec} specularExponent={f.exp} lightingColor="#fff" result="spec">
            <feDistantLight azimuth="235" elevation="58" />
          </feSpecularLighting>
          <feFlood style={{ floodColor: "var(--seal)" }} result="col" />
          <feComposite in="col" in2="diff" operator="arithmetic" k1="1.08" result="shaded" />
          <feComposite in="spec" in2="P" operator="in" result="specM" />
          <feComposite in="shaded" in2="specM" operator="arithmetic" k2="1" k3={f.add} result="lit" />
          {finish === "metallic" && (
            <>
              {/* nhũ kim tuyến: chấm sáng li ti */}
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="2" result="gl" />
              <feColorMatrix in="gl" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  9 0 0 0 -5.6" result="glit" />
              <feComposite in="glit" in2="P" operator="in" result="glitM" />
              <feComposite in="lit" in2="glitM" operator="arithmetic" k2="1" k3="0.35" result="lit2" />
            </>
          )}
          <feComposite in={finish === "metallic" ? "lit2" : "lit"} in2="P" operator="in" result="seal" />
          {/* 4. Bóng đổ: bóng tiếp xúc sát mép + bóng mềm lan rộng */}
          <feGaussianBlur in="P" stdDeviation="1.6" result="c1" />
          <feOffset in="c1" dx="0.6" dy="1.6" result="c2" />
          <feFlood floodColor="#20130a" floodOpacity="0.55" />
          <feComposite in2="c2" operator="in" result="contact" />
          <feGaussianBlur in="P" stdDeviation="7" result="s1" />
          <feOffset in="s1" dx="3" dy="9" result="s2" />
          <feFlood floodColor="#20130a" floodOpacity="0.35" />
          <feComposite in2="s2" operator="in" result="soft" />
          <feMerge>
            <feMergeNode in="soft" />
            <feMergeNode in="contact" />
            <feMergeNode in="seal" />
          </feMerge>
        </filter>
      </defs>

      <g filter={u("wax")} style={{ isolation: "isolate" }}>
        {/* R: vũng sáp, loang không đều + vài giọt tràn */}
        <g filter={u("edge")} fill="#ff0000" style={{ mixBlendMode: "screen" }}>
          <circle cx={C} cy={C} r="86" />
          <ellipse cx="186" cy="160" rx="22" ry="15" />
          <ellipse cx="52" cy="70" rx="15" ry="12" />
          <ellipse cx="78" cy="196" rx="14" ry="10" />
        </g>
        {/* G: mặt ấn */}
        <circle cx={C} cy={C} r="58" fill="#00ff00" style={{ mixBlendMode: "screen" }} />
        {/* B: hoa văn */}
        <g style={{ mixBlendMode: "screen" }}>
          <Design design={design} g={g} b={b} font={font} />
        </g>
      </g>
    </svg>
  );
}

type SealProps = Omit<Parameters<typeof WaxSeal>[0], "style">;

/**
 * Con dấu bẻ được: con dấu nguyên + hai nửa theo vết nứt răng cưa (chỉ hiện khi bẻ, tránh lộ đường nứt).
 * Khi phần tử cha có `.is-open` thì hai nửa văng ra và rơi (europe.css).
 */
export function BreakableSeal(props: SealProps & { children?: ReactNode }) {
  const { className = "", children, ...seal } = props;
  return (
    <span className={`eu-seal-break relative block ${className}`}>
      <span className="eu-seal-whole absolute inset-0">
        <WaxSeal {...seal} className="h-full w-full" />
      </span>
      <span className="eu-seal-half eu-seal-l absolute inset-0">
        <WaxSeal {...seal} id={`${seal.id}-l`} className="h-full w-full" />
      </span>
      <span className="eu-seal-half eu-seal-r absolute inset-0">
        <WaxSeal {...seal} id={`${seal.id}-r`} className="h-full w-full" />
      </span>
      {children}
    </span>
  );
}
