/** Biểu tượng nét mảnh cho nút HUD game (không dùng emoji); minh họa màu nằm ở GameIcons.tsx */

type P = { className?: string };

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

export function MusicIcon({ className = "size-5", off = false }: P & { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M9 18V6l10-2v12" />
      <circle {...line} cx="6.5" cy="18" r="2.5" />
      <circle {...line} cx="16.5" cy="16" r="2.5" />
      {off && <path {...line} d="M3 3l18 18" />}
    </svg>
  );
}

export function SpeakerIcon({ className = "size-5", off = false }: P & { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M4 9h4l5-4v14l-5-4H4z" />
      {off ? <path {...line} d="M16 9l5 6M21 9l-5 6" /> : <path {...line} d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />}
    </svg>
  );
}

export function ScrollListIcon({ className = "size-6" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6z" />
      <path {...line} d="M9 8h7M9 12h7M9 16h4" />
      <path {...line} d="M6 3a2 2 0 0 0-2 2v2h2" />
    </svg>
  );
}

export function TrophyIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path {...line} d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M9 18h6" />
    </svg>
  );
}

export function HandCoinIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <circle {...line} cx="15" cy="7" r="3.5" />
      <path {...line} d="M3 14h3l4 2h4a1.5 1.5 0 0 1 0 3H9M6 14v6M14 17l5-2a1.5 1.5 0 0 1 1.5 2.5L14 21H6" />
    </svg>
  );
}
