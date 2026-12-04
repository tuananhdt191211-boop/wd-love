import type { ReactNode } from "react";
import { AnimatedText } from "./AnimatedText";
import { FlowerPic } from "./Decor";
import { WaxSeal } from "./Europe";
import type { Flower } from "./flowers";
import { Photo, type HeroProps } from "./Heroes";

function Rise({ delay, children, className = "" }: { delay: number; children: ReactNode; className?: string }) {
  return (
    <div className={`fade-up ${className}`} style={{ animationDelay: `${delay}s` }}>
      {children}
    </div>
  );
}

const DEFAULT_FLOWERS: Flower[] = ["rose-cream", "peony-blush", "fern"];

/**
 * Bố cục atelier: bộ thiệp in châu Âu chụp từ trên xuống: tấm thiệp giấy cotton (ảnh cưới in viền,
 * tên chữ hoa giãn cách), tấm thiệp phụ lệch phía sau, dấu sáp đè góc và hoa thật đặt trên nền vải lanh.
 */
export function AtelierHero({ template: t, groomName, brideName, shortDate, images }: HeroProps) {
  const fl = t.decor?.flowers ?? DEFAULT_FLOWERS;
  const [a, b, c] = [fl[0], fl[1 % fl.length], fl[2 % fl.length]];
  const [day, month, year] = shortDate.split(" . ");

  return (
    <header className="await-open relative flex min-h-[100svh] flex-col items-center justify-center py-16 text-center">
      <Rise delay={0.05}>
        <p className={`${t.headingFont} eu-spaced text-[10px] text-[var(--muted)]`}>Together with their families</p>
      </Rise>

      <div className="relative mt-10 w-[17.5rem] sm:w-[19rem]">
        {/* Hoa thật nằm dưới bộ thiệp */}
        <FlowerPic name={c} className="eu-object floral-pop absolute -left-20 -top-14 z-0 w-40 -rotate-[30deg]" style={{ animationDelay: "0.9s" }} />
        <FlowerPic name={a} className="eu-object floral-pop absolute -left-16 -top-6 z-0 w-36" style={{ animationDelay: "1.1s" }} />

        {/* Tấm thiệp phụ phía sau (thẻ hồi đáp) */}
        <Rise delay={0.25} className="absolute inset-0 z-0">
          <div className="eu-hero-back eu-paper eu-card-shadow flex h-full w-full items-end justify-center pb-6">
            <p className={`${t.headingFont} eu-spaced text-[8px] text-[var(--muted)]`}>Kindly reply · {day}.{month}</p>
          </div>
        </Rise>

        <Rise delay={0.15} className="relative z-[1]">
          <div className="eu-hero-card eu-paper eu-card-shadow px-6 pb-8 pt-6">
            <span className="pointer-events-none absolute inset-2.5 border border-[color-mix(in_oklab,var(--accent)_35%,transparent)]" aria-hidden />
            <div className="eu-photo-mat relative mx-auto w-[78%]">
              <Photo src={images[0]} className="aspect-[4/5] w-full" />
            </div>
            <h1 className={`${t.headingFont} eu-spaced mt-6 text-lg leading-snug sm:text-xl`}>
              <AnimatedText text={groomName} delay={0.8} step={0.04} className="block" />
              <span className={`${t.nameFont} my-0.5 block text-3xl normal-case tracking-normal text-[var(--accent)]`}>&amp;</span>
              <AnimatedText text={brideName} delay={1.3} step={0.04} className="block" />
            </h1>
            <div className={`${t.headingFont} mt-4 flex items-center justify-center gap-3 text-xs tracking-[0.3em] text-[var(--muted)]`}>
              <span>{day}</span>
              <span className="h-3 w-px bg-current" />
              <span>{month}</span>
              <span className="h-3 w-px bg-current" />
              <span>{year}</span>
            </div>
          </div>
        </Rise>

        {/* Dấu sáp đè góc dưới phải, nhành hoa cài dưới dấu */}
        <FlowerPic name={b} className="eu-object floral-pop absolute -bottom-12 -right-16 z-[2] w-32 rotate-[150deg]" style={{ animationDelay: "1.4s" }} />
        <Rise delay={1.6} className="absolute -bottom-9 -right-7 z-[3] w-24 rotate-[-12deg]">
          <WaxSeal
            id="eu-hero-seal"
            groomName={groomName}
            brideName={brideName}
            font={t.headingFont}
            design={t.sealDesign}
            finish={t.sealFinish}
            className="h-full w-full"
          />
        </Rise>
      </div>

      <Rise delay={2} className="mt-16">
        <p className={`${t.nameFont} text-3xl text-[var(--accent)]`}>Save the date</p>
      </Rise>
      <p className="mt-6 animate-bounce text-sm opacity-60" aria-hidden>
        ↓
      </p>
    </header>
  );
}
