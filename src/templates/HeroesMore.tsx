import type { ReactNode } from "react";
import { AnimatedText } from "./AnimatedText";
import { FlowerPic } from "./Decor";
import { Photo, type HeroProps } from "./Heroes";

/** Bố cục bổ sung: floral (hoa thật), minimal (tối giản), luxe (đen vàng). Gốc có "await-open" như các hero khác. */

function Rise({ delay, children, className = "" }: { delay: number; children: ReactNode; className?: string }) {
  return (
    <div className={`fade-up ${className}`} style={{ animationDelay: `${delay}s` }}>
      {children}
    </div>
  );
}

function parts(shortDate: string) {
  const [day, month, year] = shortDate.split(" . ");
  return { day, month, year };
}

/** Ảnh vòm cao, hai cụm hoa thật ôm góc trên phải và dưới trái */
export function FloralHero({ template: t, groomName, brideName, shortDate, images }: HeroProps) {
  const flowers = t.decor?.flowers ?? ["rose-pink", "peony-blush", "fern"];
  const [a, b, c] = [flowers[0], flowers[1 % flowers.length], flowers[2 % flowers.length]];
  return (
    <header className="await-open flex min-h-[100svh] flex-col items-center justify-center py-14 text-center">
      <Rise delay={0.1}>
        <p className={`${t.headingFont} text-[11px] uppercase tracking-[0.5em] text-[var(--muted)]`}>Save the date</p>
      </Rise>
      <div className="relative mt-8 w-60 sm:w-72">
        <Rise delay={0.2} className="relative">
          <span className="absolute -inset-2.5 rounded-t-full border border-[var(--accent)]/40" aria-hidden />
          <Photo src={images[0]} className="relative aspect-[3/4.2] w-full rounded-t-full shadow-[0_25px_50px_-20px_rgba(0,0,0,0.35)]" />
        </Rise>
        <FlowerPic name={c} className="floral-stem absolute -right-12 -top-10 w-28 rotate-[40deg]" />
        <FlowerPic name={a} className="floral-pop absolute -right-14 -top-4 w-36" style={{ animationDelay: "0.6s" }} />
        <FlowerPic name={b} className="floral-pop absolute -right-4 top-16 w-20" style={{ animationDelay: "0.8s" }} />
        <FlowerPic name={c} className="floral-stem absolute -bottom-6 -left-14 w-28 -rotate-[140deg]" />
        <FlowerPic name={a} className="floral-pop absolute -bottom-10 -left-16 w-40 -scale-x-100" style={{ animationDelay: "1s" }} />
        <FlowerPic name={b} className="floral-pop absolute -left-6 bottom-14 w-20" style={{ animationDelay: "1.2s" }} />
      </div>
      <h1 className={`${t.nameFont} mt-14 text-5xl leading-tight text-[var(--accent)] sm:text-6xl`}>
        <AnimatedText text={groomName} delay={1.2} className="block" />
        <Rise delay={1.6} className="my-1 text-2xl text-[var(--muted)]">
          &amp;
        </Rise>
        <AnimatedText text={brideName} delay={1.8} className="block" />
      </h1>
      <Rise delay={2.3} className={`${t.headingFont} mt-6 flex items-center gap-4 text-lg tracking-[0.3em]`}>
        <span className="h-px w-10 bg-[var(--accent)]/60" />
        {shortDate}
        <span className="h-px w-10 bg-[var(--accent)]/60" />
      </Rise>
      <p className="mt-10 animate-bounce text-sm opacity-70" aria-hidden>
        ↓
      </p>
    </header>
  );
}

/** Tối giản kiểu biên tập: chữ lớn, nhiều khoảng trắng, ảnh có khung lệch */
export function MinimalHero({ template: t, groomName, brideName, shortDate, images }: HeroProps) {
  const { day, month, year } = parts(shortDate);
  return (
    <header className="await-open flex min-h-[100svh] flex-col justify-center py-14 text-left">
      <Rise delay={0.1} className="flex items-center justify-between text-[10px] uppercase tracking-[0.4em] text-[var(--muted)]">
        <span>The wedding of</span>
        <span>
          {day}.{month}
        </span>
      </Rise>
      <div className="minimal-rule mt-3 h-px w-full bg-[var(--text)]" />
      <h1 className={`${t.nameFont} mt-8 text-[3.4rem] leading-[0.95] sm:text-7xl`}>
        <AnimatedText text={groomName} delay={0.4} step={0.05} className="block" />
        <Rise delay={0.9} className={`${t.headingFont} my-2 text-2xl italic text-[var(--accent)]`}>
          and
        </Rise>
        <AnimatedText text={brideName} delay={1} step={0.05} className="block text-right" />
      </h1>
      <Rise delay={1.5} className="relative mt-10 self-end">
        <span className="absolute -left-3 -top-3 h-full w-full border border-[var(--text)]/60" aria-hidden />
        <Photo src={images[0]} className="relative aspect-[4/5] w-56 grayscale-[30%] sm:w-64" />
      </Rise>
      <Rise delay={2} className="mt-10 flex items-end justify-between">
        <p className={`${t.headingFont} text-6xl font-light leading-none`}>{year}</p>
        <p className="max-w-[10rem] text-right text-[11px] uppercase leading-relaxed tracking-[0.25em] text-[var(--muted)]">
          Trân trọng kính mời bạn đến chung vui
        </p>
      </Rise>
      <div className="minimal-rule mt-4 h-px w-full bg-[var(--text)]" />
    </header>
  );
}

/** Đen vàng: nền tối, vòng vàng quay chậm quanh ảnh tròn, chữ lồng óng ánh */
export function LuxeHero({ template: t, groomName, brideName, shortDate, images }: HeroProps) {
  const g = [...(groomName.trim().split(/\s+/).pop() ?? "")][0] ?? "";
  const b = [...(brideName.trim().split(/\s+/).pop() ?? "")][0] ?? "";
  return (
    <header className="await-open relative flex min-h-[100svh] flex-col items-center justify-center py-14 text-center">
      <div className="luxe-frame pointer-events-none absolute inset-x-0 inset-y-6" aria-hidden />
      <Rise delay={0.1}>
        <p className={`${t.headingFont} text-[11px] uppercase tracking-[0.55em] text-[var(--accent)]`}>Wedding invitation</p>
      </Rise>
      <Rise delay={0.3} className={`${t.headingFont} shimmer mt-6 text-7xl leading-none`}>
        {g}
        <span className="mx-1 text-4xl italic">&amp;</span>
        {b}
      </Rise>
      <div className="relative mt-10 h-56 w-56 sm:h-64 sm:w-64">
        <span className="luxe-ring absolute -inset-4 rounded-full" aria-hidden />
        <span className="absolute -inset-1.5 rounded-full border border-[var(--accent)]/70" aria-hidden />
        <Rise delay={0.6} className="h-full w-full">
          <Photo src={images[0]} className="h-full w-full rounded-full" />
        </Rise>
      </div>
      <h1 className={`${t.nameFont} mt-10 text-4xl leading-tight sm:text-5xl`}>
        <AnimatedText text={groomName} delay={1} />
        <span className="mx-3 text-[var(--accent)]">&amp;</span>
        <AnimatedText text={brideName} delay={1.5} />
      </h1>
      <Rise delay={2.2} className={`${t.headingFont} mt-6 flex items-center gap-3 tracking-[0.4em] text-[var(--accent)]`}>
        <span>◆</span>
        {shortDate}
        <span>◆</span>
      </Rise>
      <p className="mt-10 animate-bounce text-sm text-[var(--accent)] opacity-70" aria-hidden>
        ↓
      </p>
    </header>
  );
}
