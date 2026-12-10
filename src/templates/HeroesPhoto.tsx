import type { CSSProperties, ReactNode } from "react";
import { AnimatedText } from "./AnimatedText";
import { Photo, type HeroProps } from "./Heroes";
import { dateParts } from "./HeroesVN";

/**
 * Sáu bố cục bìa lấy ảnh cưới làm chủ đạo (CSS trong photo.css, lớp ph-*):
 * - ribbon: ảnh tràn màn hình, khung viền trắng tự vẽ, nơ ruy băng thả xuống, tên viết tay
 * - heartframe: ảnh trong khung trái tim nguyên vẹn (không bao giờ vẽ tim nứt/vỡ), viền đôi tự vẽ
 * - hyred: ảnh giữa hai tấm rèm nhung vén sang hai bên, thẻ 囍 treo đung đưa
 * - stamp: ảnh thành con tem răng cưa, dấu bưu điện đóng ngày cưới, dòng địa chỉ viết tay
 * - glass: ảnh tràn màn hình có vệt nắng trôi, thẻ kính mờ ghi tên, ngày, giờ, nơi
 * - diptych: hai ảnh dọc trượt vào từ hai phía, huy hiệu "&" và ngày ở giữa
 * Gốc mỗi hero có "await-open": animation chỉ chạy sau khi khách mở thiệp.
 */

/** Chữ Hỷ cần font CJK của máy; font chữ Việt của mẫu không có chữ này */
const CJK: CSSProperties = { fontFamily: '"Noto Serif SC", "Noto Serif CJK SC", "Songti SC", "SimSun", "Microsoft YaHei", serif' };

function Rise({ delay, children, className = "", style }: { delay: number; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`fade-up ${className}`} style={{ animationDelay: `${delay}s`, ...style }}>
      {children}
    </div>
  );
}

function ScrollCue({ className = "", label }: { className?: string; label: string }) {
  return (
    <div className={`md-cue flex flex-col items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.4em] ${className}`} aria-hidden>
      {label}
      <span className="md-cue-line h-10 w-px bg-current" />
    </div>
  );
}

/** Tên hiện dần từ trái sang phải như đang được viết tay */
function Written({ text, delay, className = "" }: { text: string; delay: number; className?: string }) {
  return (
    <span className={`ph-write inline-block ${className}`} style={{ animationDelay: `${delay}s` }}>
      {text}
    </span>
  );
}

/* ───────────── Nơ lụa ───────────── */

function Bow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 92" className={className} aria-hidden>
      <defs>
        <linearGradient id="ph-satin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "color-mix(in oklab, var(--accent) 70%, white)" }} />
          <stop offset="0.45" style={{ stopColor: "var(--accent)" }} />
          <stop offset="1" style={{ stopColor: "color-mix(in oklab, var(--accent) 65%, black)" }} />
        </linearGradient>
      </defs>
      <g className="ph-tail ph-tail-l">
        <path d="M57 34 C 52 50, 44 66, 34 82 L 45 78 L 49 90 C 56 70, 60 52, 60 36 Z" fill="url(#ph-satin)" />
      </g>
      <g className="ph-tail ph-tail-r">
        <path d="M63 34 C 68 50, 76 66, 86 82 L 75 78 L 71 90 C 64 70, 60 52, 60 36 Z" fill="url(#ph-satin)" />
      </g>
      <path d="M60 31 C 42 8, 8 10, 12 30 C 16 48, 44 44, 60 31 Z" fill="url(#ph-satin)" />
      <path d="M60 31 C 78 8, 112 10, 108 30 C 104 48, 76 44, 60 31 Z" fill="url(#ph-satin)" />
      {/* nếp gấp sáng trên hai vòng nơ */}
      <path d="M56 29 C 44 16, 24 16, 20 27" fill="none" stroke="white" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M64 29 C 76 16, 96 16, 100 27" fill="none" stroke="white" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
      <ellipse cx="60" cy="32" rx="7.5" ry="9" fill="url(#ph-satin)" stroke="color-mix(in oklab, var(--accent) 60%, black)" strokeOpacity="0.35" />
    </svg>
  );
}

function RibbonHero({ template: t, groomName, brideName, shortDate, images, tx }: HeroProps) {
  const { d, m, y, wd } = dateParts(shortDate);
  return (
    <header className="await-open ph-ribbon text-center">
      <div className="relative left-1/2 h-[100svh] w-screen -translate-x-1/2 overflow-hidden">
        <Photo src={images[0]} className="ph-kenburns absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/70" aria-hidden />
        {/* khung viền trắng tự vẽ quanh ảnh */}
        <span className="ph-frame pointer-events-none absolute inset-3.5 border border-white/80" aria-hidden />
        <Bow className="ph-bow absolute left-1/2 top-0 w-28 -translate-x-1/2 drop-shadow-[0_8px_10px_rgba(0,0,0,0.35)] sm:w-32" />

        <Rise delay={0.9} className="absolute inset-x-0 top-[22%] text-white">
          <p className={`${t.headingFont} op-on-dark text-[11px] font-semibold uppercase tracking-[0.55em]`}>We&apos;re getting married</p>
        </Rise>

        <div className="absolute inset-x-0 bottom-0 px-6 pb-12 text-white">
          <h1 className={`${t.nameFont} op-on-dark text-[3.2rem] leading-[1.1] sm:text-6xl`}>
            <Written text={groomName} delay={1.1} className="block" />
            <Rise delay={2} className="my-1 text-2xl">
              &amp;
            </Rise>
            <Written text={brideName} delay={2.3} className="block" />
          </h1>
          <Rise delay={3} className={`${t.headingFont} op-on-dark mx-auto mt-6 flex max-w-xs items-center justify-center gap-4 text-xs font-semibold uppercase tracking-[0.35em]`}>
            <span className="h-px flex-1 bg-white/60" />
            {wd} · {d}.{m}.{y}
            <span className="h-px flex-1 bg-white/60" />
          </Rise>
          <ScrollCue label={tx.scrollDown} className="mt-8 text-white/85" />
        </div>
      </div>
    </header>
  );
}

/* ───────────── Khung tim ───────────── */

/** Trái tim nguyên vẹn, cùng hình với mặt nạ ảnh trong photo.css */
const HEART = "M50 88 C 22 68, 2 50, 2 28 C 2 12, 14 2, 28 2 C 38 2, 46 8, 50 17 C 54 8, 62 2, 72 2 C 86 2, 98 12, 98 28 C 98 50, 78 68, 50 88 Z";

function HeartFrameHero({ template: t, groomName, brideName, shortDate, images, tx }: HeroProps) {
  const { d, m, y, wd } = dateParts(shortDate);
  return (
    <header className="await-open ph-heart relative flex min-h-[100svh] flex-col items-center justify-center py-12 text-center">
      <Rise delay={0.1}>
        <p className={`${t.nameFont} text-3xl text-[var(--accent)]`}>Save our date</p>
      </Rise>

      <div className="relative mt-6 w-full max-w-[21rem]">
        <div className="ph-heart-pop relative aspect-[100/90] w-full">
          <div className="ph-heart-mask absolute inset-0">
            <Photo src={images[0]} className="ph-heart-beat h-full w-full" maxCrop={0.6} />
          </div>
          <svg viewBox="-4 -4 108 98" className="draw absolute -inset-[4%] h-[108%] w-[108%] overflow-visible text-[var(--accent)]" aria-hidden>
            <path d={HEART} pathLength={1} fill="none" stroke="currentColor" strokeWidth="0.7" style={{ animationDelay: "0.5s" }} />
            <path d={HEART} pathLength={1} fill="none" stroke="currentColor" strokeWidth="0.35" transform="translate(50 45) scale(1.06) translate(-50 -45)" style={{ animationDelay: "0.9s" }} />
          </svg>
        </div>
        {/* tim nhỏ bay lên quanh khung */}
        {[
          ["8%", "0s", "0.9"],
          ["86%", "1.4s", "0.7"],
          ["20%", "2.6s", "0.6"],
          ["72%", "3.4s", "1"],
        ].map(([left, delay, scale], i) => (
          <span key={i} className="ph-float absolute bottom-[10%] text-[var(--accent)]" style={{ left, animationDelay: delay, scale }} aria-hidden>
            ♥
          </span>
        ))}
      </div>

      <h1 className={`${t.nameFont} mt-8 text-5xl leading-[1.15] sm:text-6xl`}>
        <AnimatedText text={groomName} delay={1} />
        <span className="mx-3 text-[var(--accent)]">&amp;</span>
        <AnimatedText text={brideName} delay={1.4} />
      </h1>

      <Rise delay={1.9} className={`${t.headingFont} mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-xs font-semibold uppercase tracking-[0.25em]`}>
        <span className="border-y border-[var(--accent)]/40 py-2">{wd}</span>
        <span className="text-4xl font-normal leading-none text-[var(--accent)]">{d}</span>
        <span className="border-y border-[var(--accent)]/40 py-2">
          {m} · {y}
        </span>
      </Rise>
      <ScrollCue label={tx.scrollDown} className="mt-10 text-[var(--muted)]" />
    </header>
  );
}

/* ───────────── Rèm hỷ ───────────── */

function HyRedHero({ template: t, groomName, brideName, shortDate, images, tx }: HeroProps) {
  const { d, m, y, wd } = dateParts(shortDate);
  return (
    <header className="await-open ph-hy relative left-1/2 w-screen -translate-x-1/2 overflow-hidden text-center text-[#fbe9c6]">
      <div className="relative mx-auto flex min-h-[100svh] max-w-xl flex-col items-center px-6 pb-12 pt-16">
        {/* diềm rèm phía trên */}
        <div className="ph-valance absolute inset-x-0 top-0 h-10" aria-hidden />

        {/* thẻ Hỷ treo trên sợi dây vàng, đung đưa */}
        <div className="ph-tag absolute left-1/2 top-6 z-20 -ml-7 flex flex-col items-center" aria-hidden>
          <span className="h-10 w-px bg-[#e8c77e]" />
          <span className="grid h-14 w-14 place-content-center rounded-full border-2 border-[#e8c77e] bg-[var(--accent)] text-3xl text-[#f6d98f] shadow-[0_8px_16px_rgba(0,0,0,0.45)]" style={CJK}>
            囍
          </span>
          <span className="ph-tassel mt-0.5 h-6 w-1.5 rounded-b-full bg-[#e8c77e]" />
        </div>

        <div className="relative mt-24 w-full max-w-[19rem]">
          <div className="rounded-t-[999px] border-2 border-[#e8c77e]/70 p-2">
            <Photo src={images[0]} className="aspect-[3/4] w-full rounded-t-[999px]" />
          </div>
          {/* hai tấm rèm nhung phủ kín ảnh rồi vén sang hai bên */}
          <span className="ph-drape ph-drape-l" aria-hidden />
          <span className="ph-drape ph-drape-r" aria-hidden />
        </div>

        <Rise delay={1.6} className={`${t.headingFont} mt-8 text-[11px] font-semibold uppercase tracking-[0.5em] text-[#e8c77e]`}>
          {tx.ceremony}
        </Rise>
        <h1 className={`${t.nameFont} mt-3 text-5xl leading-[1.15]`}>
          <AnimatedText text={groomName} delay={1.8} className="block" />
          <Rise delay={2.2} className="my-1 text-2xl text-[#e8c77e]" style={CJK}>
            囍
          </Rise>
          <AnimatedText text={brideName} delay={2.4} className="block" />
        </h1>
        <Rise delay={2.9} className={`${t.headingFont} mt-6 flex items-center gap-3 text-sm tracking-[0.3em]`}>
          <span className="h-px w-8 bg-[#e8c77e]" />
          {wd} · {d}.{m}.{y}
          <span className="h-px w-8 bg-[#e8c77e]" />
        </Rise>
        <ScrollCue label={tx.scrollDown} className="mt-10 text-[#e8c77e]" />
      </div>
    </header>
  );
}

/* ───────────── Tem thư ───────────── */

function StampHero({ template: t, groomName, brideName, shortDate, images, tx }: HeroProps) {
  const { d, m, y } = dateParts(shortDate);
  return (
    <header className="await-open ph-stamp-page relative flex min-h-[100svh] flex-col items-center justify-center py-12">
      <Rise delay={0.1} className={`${t.headingFont} text-[10px] font-semibold uppercase tracking-[0.45em] text-[var(--accent)]`}>
        {tx.loveMail}
      </Rise>

      <div className="relative mt-8 w-full max-w-[18rem]">
        <div className="ph-stamp-shadow drop-in rotate-[-3deg]">
        <div className="ph-stamp relative">
          <div className="relative">
            <Photo src={images[0]} className="aspect-[4/5] w-full" />
            <span className={`${t.headingFont} absolute right-2 top-2 bg-[var(--surface)]/90 px-1.5 text-sm font-semibold text-[var(--accent)]`}>♥ {y}</span>
          </div>
          <p className={`${t.headingFont} mt-2 flex justify-between text-[9px] font-semibold uppercase tracking-[0.3em] text-[var(--muted)]`}>
            <span>{tx.vietnam}</span>
            <span>{tx.weddingStamp}</span>
          </p>
        </div>
        </div>

        {/* dấu bưu điện: vòng tròn ghi ngày + các đường lượn hủy tem */}
        <svg viewBox="0 0 160 100" className="ph-postmark absolute -right-14 -top-14 w-44 text-[var(--accent)]" aria-hidden>
          <defs>
            <path id="ph-pm-top" d="M18 50 A 32 32 0 0 1 82 50" />
            <path id="ph-pm-bot" d="M14 50 A 36 36 0 0 0 86 50" />
          </defs>
          <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="50" cy="50" r="28" fill="none" stroke="currentColor" strokeWidth="1" />
          <text className={t.headingFont} fontSize="8" fontWeight="600" letterSpacing="2" fill="currentColor">
            <textPath href="#ph-pm-top" startOffset="50%" textAnchor="middle">
              {tx.weddingDayCaps}
            </textPath>
          </text>
          <text className={t.headingFont} x="50" y="49" fontSize="11" fontWeight="700" textAnchor="middle" fill="currentColor">
            {d}.{m}
          </text>
          <text className={t.headingFont} x="50" y="61" fontSize="8" textAnchor="middle" fill="currentColor">
            {y}
          </text>
          {[0, 9, 18, 27].map((dy) => (
            <path key={dy} d={`M92 ${34 + dy} q 8 -6 16 0 t 16 0 t 16 0 t 16 0`} fill="none" stroke="currentColor" strokeWidth="1.8" />
          ))}
        </svg>
      </div>

      <div className="mt-10 w-full max-w-xs text-left">
        <Rise delay={1.4} className={`${t.headingFont} text-[10px] font-semibold uppercase tracking-[0.35em] text-[var(--muted)]`}>
          {tx.fromUs}
        </Rise>
        <h1 className={`${t.nameFont} mt-2 text-[2.6rem] leading-[1.25]`}>
          <span className="ph-line block border-b border-dashed border-current/35 pb-1">
            <Written text={groomName} delay={1.6} />
          </span>
          <span className="ph-line block border-b border-dashed border-current/35 pb-1">
            <span className="mr-2 text-2xl text-[var(--accent)]">&amp;</span>
            <Written text={brideName} delay={2.4} />
          </span>
        </h1>
      </div>
      <ScrollCue label={tx.scrollDown} className="mt-10 text-[var(--muted)]" />
    </header>
  );
}

/* ───────────── Kính mờ ───────────── */

function GlassHero({ template: t, groomName, brideName, shortDate, images, timeText, venueName, tx }: HeroProps) {
  const { d, m, y, wd } = dateParts(shortDate);
  return (
    <header className="await-open ph-glass text-left">
      <div className="relative left-1/2 h-[100svh] w-screen -translate-x-1/2 overflow-hidden">
        <Photo src={images[0]} className="ph-drift absolute inset-0 h-full w-full" />
        <div className="ph-leak absolute inset-0" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/55" aria-hidden />

        <Rise delay={0.3} className="absolute inset-x-0 top-0 mx-auto flex max-w-xl justify-between px-6 pt-8 text-white">
          <span className={`${t.headingFont} op-on-dark text-[10px] font-semibold uppercase tracking-[0.45em]`}>Save the date</span>
          <span className={`${t.headingFont} op-on-dark text-[10px] font-semibold uppercase tracking-[0.45em]`}>{y}</span>
        </Rise>

        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-xl px-5 pb-10">
          <div className="ph-glass-card rounded-[1.75rem] p-6 text-white">
            <h1 className={`${t.nameFont} text-[2.7rem] leading-[1.1] sm:text-5xl`}>
              <AnimatedText text={groomName} delay={0.9} className="block" />
              <span className="block pl-10">
                <span className="mr-2 text-2xl opacity-80">&amp;</span>
                <AnimatedText text={brideName} delay={1.3} />
              </span>
            </h1>
            <Rise delay={1.8} className={`${t.headingFont} mt-5 grid grid-cols-3 divide-x divide-white/30 border-t border-white/30 pt-4 text-center`}>
              <span>
                <span className="block text-[9px] font-semibold uppercase tracking-[0.3em] opacity-80">{wd}</span>
                <span className="text-lg">
                  {d}.{m}
                </span>
              </span>
              <span>
                <span className="block text-[9px] font-semibold uppercase tracking-[0.3em] opacity-80">{tx.time}</span>
                <span className="text-lg">{timeText ?? "--:--"}</span>
              </span>
              <span className="min-w-0 px-2">
                <span className="block text-[9px] font-semibold uppercase tracking-[0.3em] opacity-80">{tx.at}</span>
                <span className="block truncate text-sm leading-7">{venueName ?? tx.party}</span>
              </span>
            </Rise>
          </div>
          <ScrollCue label={tx.scrollDown} className="mt-6 text-white/85" />
        </div>
      </div>
    </header>
  );
}

/* ───────────── Đôi ảnh ───────────── */

function DiptychHero({ template: t, groomName, brideName, shortDate, images, tx }: HeroProps) {
  const { d, m, y } = dateParts(shortDate);
  const second = images[1] ?? images[0] ?? null;
  return (
    <header className="await-open ph-diptych relative flex min-h-[100svh] flex-col items-center justify-center py-12 text-center">
      <Rise delay={0.1} className={`${t.headingFont} text-[10px] font-semibold uppercase tracking-[0.5em] text-[var(--accent)]`}>
        Two hearts · One day
      </Rise>

      <div className="relative mt-7 grid w-full max-w-sm grid-cols-2 gap-2.5">
        <div className="ph-from-top overflow-hidden rounded-t-[999px]">
          <Photo src={images[0]} className="aspect-[3/5] w-full" />
        </div>
        <div className="ph-from-bottom mt-10 overflow-hidden rounded-b-[999px]">
          <Photo src={second} className="aspect-[3/5] w-full" />
        </div>
        <Rise
          delay={1.2}
          className="absolute bottom-0 left-1/2 z-10 grid h-20 w-20 -translate-x-1/2 translate-y-1/2 place-content-center rounded-full border border-[var(--accent)]/50 bg-[var(--surface)] shadow-[0_0_0_5px_var(--bg),0_14px_30px_-12px_rgba(0,0,0,0.45)]"
        >
          <span className={`${t.nameFont} text-3xl leading-none text-[var(--accent)]`}>&amp;</span>
          <span className={`${t.headingFont} mt-1 text-[10px] font-semibold tracking-[0.2em]`}>
            {d}.{m}.{y.slice(2)}
          </span>
        </Rise>
      </div>

      <div className="mt-14 grid w-full max-w-sm grid-cols-2 gap-2.5">
        <h1 className="contents">
          <span className={`${t.nameFont} text-3xl leading-tight`}>
            <AnimatedText text={groomName} delay={1.5} />
          </span>
          <span className={`${t.nameFont} text-3xl leading-tight`}>
            <AnimatedText text={brideName} delay={1.8} />
          </span>
        </h1>
        <span className={`${t.headingFont} text-[10px] font-semibold uppercase tracking-[0.35em] text-[var(--muted)]`}>{tx.groom}</span>
        <span className={`${t.headingFont} text-[10px] font-semibold uppercase tracking-[0.35em] text-[var(--muted)]`}>{tx.bride}</span>
      </div>
      <ScrollCue label={tx.scrollDown} className="mt-10 text-[var(--muted)]" />
    </header>
  );
}

export { DiptychHero, GlassHero, HeartFrameHero, HyRedHero, RibbonHero, StampHero };
