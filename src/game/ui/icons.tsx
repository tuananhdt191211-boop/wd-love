/** Biểu tượng vẽ tay bằng SVG cho HUD game (không dùng emoji) */

type P = { className?: string };

export function CoinIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle cx="12" cy="12" r="10" fill="#facc15" stroke="#b45309" strokeWidth="2" />
      <circle cx="12" cy="12" r="5.5" fill="none" stroke="#ca8a04" strokeWidth="1.6" />
      <path d="M8 7.5a6 6 0 0 1 4-1.5" stroke="#fef9c3" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function StarIcon({ className = "size-5", fill = "#f43f5e" }: P & { fill?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.2 1.3-6.6L2.5 9.3l6.6-.8z" fill={fill} stroke="#9f1239" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function PotIcon({ className = "size-6" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M4 11h16v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" />
      <path {...line} d="M2 11h2M20 11h2M9 7c0-1.5 1-2 1-3.5M13 7c0-1.5 1-2 1-3.5" />
    </svg>
  );
}

export function ChairIcon({ className = "size-6" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M7 3h10v8H7zM5 11h14v3H5zM7 14v7M17 14v7" />
    </svg>
  );
}

export function PeopleIcon({ className = "size-6" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle {...line} cx="9" cy="8" r="3.2" />
      <path {...line} d="M3 20c.5-3.5 3-5.5 6-5.5s5.5 2 6 5.5" />
      <circle {...line} cx="17" cy="9" r="2.5" />
      <path {...line} d="M16.5 14.6c2.4.3 4 2 4.5 4.9" />
    </svg>
  );
}

export function StreetIcon({ className = "size-6" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M3 10l3-6h12l3 6M4 10v10h16V10M3 10h18" />
      <path {...line} d="M9 20v-5h6v5" />
    </svg>
  );
}

export function GiftIcon({ className = "size-6" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="3" y="9" width="18" height="4" rx="1" fill="#fb7185" />
      <rect x="5" y="13" width="14" height="8" rx="1" fill="#f43f5e" />
      <rect x="11" y="9" width="2.5" height="12" fill="#fde047" />
      <path d="M12 9C9 9 7 7.5 8 6s3 0 4 3c1-3 3-4.5 4-3s-1 3-4 3z" fill="#fde047" stroke="#ca8a04" strokeWidth="1" />
    </svg>
  );
}

export function CloseIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function RotateIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" />
    </svg>
  );
}

export function BoxIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10" />
    </svg>
  );
}

export function HomeIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M3 11l9-7 9 7M5 10v10h14V10" />
    </svg>
  );
}

export function PlusIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function MinusIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M5 12h14" />
    </svg>
  );
}

export function FitIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}

export function BackIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M15 5l-7 7 7 7" />
    </svg>
  );
}

export function BasketIcon({ className = "size-6" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M3 10h18l-2 9a2 2 0 0 1-2 1.6H7A2 2 0 0 1 5 19z" />
      <path {...line} d="M8 10l3-6M16 10l-3-6M9 14v3M12 14v3M15 14v3" />
    </svg>
  );
}

export function PenIcon({ className = "size-4" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M4 20l1-4L16 5l3 3L8 19z" />
    </svg>
  );
}

export function QuizIcon({ className = "size-6" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle {...line} cx="12" cy="12" r="9.5" />
      <path {...line} d="M9.3 9.4a2.8 2.8 0 1 1 3.9 2.6c-.8.4-1.2 1-1.2 1.9v.4" />
      <circle cx="12" cy="17.2" r="1.1" fill="currentColor" />
    </svg>
  );
}

/** Nguyên liệu: chấm màu tròn */
export function IngDot({ color, className = "size-3" }: { color: string; className?: string }) {
  return <span className={`inline-block shrink-0 rounded-full ring-1 ring-black/15 ${className}`} style={{ background: color }} aria-hidden />;
}

/** Món ăn vẽ nhỏ cho danh sách (cùng màu với hình trong game) */
export function DishIcon({ color, accent, shape, className = "size-9" }: { color: string; accent: string; shape: string; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      {shape === "glass" ? (
        <>
          <rect x="13" y="8" width="14" height="24" rx="3" fill="#fff" stroke="#d6d3d1" />
          <rect x="15" y="15" width="10" height="15" rx="2" fill={color} />
          <circle cx="24" cy="10" r="4" fill={accent} />
        </>
      ) : shape === "pot" ? (
        <>
          <rect x="6" y="16" width="28" height="14" rx="5" fill="#57534e" />
          <ellipse cx="20" cy="16" rx="14" ry="5" fill={color} />
          <circle cx="15" cy="16" r="2.5" fill={accent} />
          <circle cx="24" cy="15" r="2" fill="#fef3c7" />
        </>
      ) : shape === "bowl" ? (
        <>
          <path d="M5 18h30l-4 12H9z" fill="#f5f5f4" stroke="#d6d3d1" />
          <ellipse cx="20" cy="18" rx="15" ry="5" fill={color} stroke="#d6d3d1" />
          <circle cx="15" cy="17" r="3" fill={accent} />
          <circle cx="25" cy="18" r="2.4" fill="#16a34a" />
        </>
      ) : shape === "roll" ? (
        <>
          <ellipse cx="20" cy="26" rx="16" ry="7" fill="#fff" stroke="#d6d3d1" />
          {[11, 20, 29].map((x) => (
            <g key={x}>
              <rect x={x - 3.5} y="12" width="7" height="14" rx="3.5" fill={color} stroke="#e7e5e4" />
              <circle cx={x} cy="17" r="2" fill={accent} />
            </g>
          ))}
        </>
      ) : (
        <>
          <ellipse cx="20" cy="24" rx="16" ry="8" fill="#fff" stroke="#d6d3d1" />
          <ellipse cx="20" cy="22" rx="11" ry="5" fill={color} />
          <ellipse cx="23" cy="21" rx="5" ry="2.5" fill={accent} />
        </>
      )}
    </svg>
  );
}
