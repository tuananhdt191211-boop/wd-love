import type { ReactNode } from "react";
import { AnimatedText } from "./AnimatedText";
import { DecorHero } from "./Decor";
import { Photo, type HeroProps } from "./Heroes";
import { monthIn, type InvLang } from "./i18n";

/**
 * Bố cục kiểu thiệp cưới Việt hiện đại (đi cùng thân "vn"):
 * - arch: ảnh trong khung vòm viền kép, "The wedding of", tên chữ thảo, khối ngày THỨ | NGÀY | THÁNG
 * - songhy: nền đỏ son, chữ Song Hỷ, ảnh tròn viền vàng, tên chú rể / cô dâu hai bên chữ Hỷ
 * - cover: ảnh cưới tràn màn hình, tên và ngày trên ảnh, bên dưới là lời mời và ảnh thứ hai lồng khung lệch
 * Gốc mỗi hero có "await-open" như các hero khác.
 */

const WEEKDAY = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
];
const WEEKDAY_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** Chữ Hỷ cần font CJK của máy; font chữ Việt của mẫu không có chữ này */
const CJK = {
  fontFamily:
    '"Noto Serif SC", "Noto Serif CJK SC", "Songti SC", "SimSun", "Microsoft YaHei", serif',
};
const GOLD = "#e8c77e";

/** "dd . mm . yyyy" → các phần + thứ (tính theo lịch, không phụ thuộc múi giờ) */
export function dateParts(shortDate: string, lang: InvLang = "vi") {
  const [d, m, y] = shortDate.split(" . ");
  const wd = (lang === "en" ? WEEKDAY_EN : WEEKDAY)[new Date(Date.UTC(+y, +m - 1, +d)).getUTCDay()] ?? "";
  return { d, m, y, wd };
}

function Rise({
  delay,
  children,
  className = "",
}: {
  delay: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`fade-up ${className}`}
      style={{ animationDelay: `${delay}s` }}
    >
      {children}
    </div>
  );
}

/** Khối ngày: THỨ | NGÀY | THÁNG · NĂM, kẻ vạch trên dưới hai bên */
export function DateRow({
  shortDate,
  hf,
  className = "",
  lang = "vi",
}: {
  shortDate: string;
  hf: string;
  className?: string;
  lang?: InvLang;
}) {
  const { d, m, y, wd } = dateParts(shortDate, lang);
  return (
    <div
      className={`${hf} mx-auto grid max-w-xs grid-cols-[1fr_auto_1fr] items-center gap-4 ${className}`}
    >
      <span className="border-y border-current/40 py-2 text-[11px] font-semibold uppercase tracking-[0.25em]">
        {wd}
      </span>
      <span className="text-6xl leading-none">{d}</span>
      <span className="border-y border-current/40 py-2 text-[11px] font-semibold uppercase tracking-[0.25em]">
        {monthIn(Number(m), lang)}
        <br />
        {y}
      </span>
    </div>
  );
}

export function ArchHero({
  template: t,
  groomName,
  brideName,
  shortDate,
  images,
  tx,
  lang,
}: HeroProps) {
  return (
    <header className="await-open relative flex min-h-[100svh] flex-col items-center justify-center pb-14 pt-16 text-center">
      <Rise delay={0.1}>
        <p
          className={`${t.headingFont} text-[11px] font-semibold uppercase tracking-[0.5em] text-[var(--accent)]`}
        >
          The wedding of
        </p>
      </Rise>
      <h1 className={`${t.nameFont} mt-4 text-5xl leading-[1.15] sm:text-6xl`}>
        <AnimatedText text={groomName} delay={0.4} className="block" />
        <Rise delay={0.9} className="text-3xl text-[var(--accent)]">
          &amp;
        </Rise>
        <AnimatedText text={brideName} delay={1.1} className="block" />
      </h1>
      <Rise delay={1.3} className="relative mt-9 w-60 sm:w-64">
        <span
          className="absolute -inset-3 rounded-t-full border border-[var(--accent)]/50"
          aria-hidden
        />
        <span
          className="absolute -inset-[22px] rounded-t-full border border-[var(--accent)]/20"
          aria-hidden
        />
        <Photo
          src={images[0]}
          className="relative aspect-[3/4] w-full rounded-t-full shadow-[0_24px_40px_-24px_rgba(0,0,0,0.55)]"
        />
      </Rise>
      <Rise delay={1.7} className="mt-11 w-full">
        <DateRow shortDate={shortDate} hf={t.headingFont} lang={lang} />
      </Rise>
      <Rise delay={2}>
        <p
          className={`${t.headingFont} mt-6 text-base italic text-[var(--muted)]`}
        >
          {tx.inviteToCelebrate}
        </p>
      </Rise>
    </header>
  );
}

/** Mây lành (vẽ nét) ở góc khung Song Hỷ */
function Cloud({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 48"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden
    >
      <path d="M8 40 c-8 0 -8 -14 4 -14 c2 -12 22 -12 24 0 c4 -8 18 -8 20 2 c4 -10 22 -10 24 2 c12 -2 14 12 2 12 Z" />
      <path d="M34 34 c0 -6 10 -6 10 0 M70 34 c0 -6 10 -6 10 0" />
    </svg>
  );
}

export function SongHyHero({
  template: t,
  groomName,
  brideName,
  shortDate,
  images,
  tx,
  lang,
}: HeroProps) {
  return (
    <header
      className="await-open vn-songhy relative left-1/2 flex min-h-[100svh] w-screen -translate-x-1/2 flex-col items-center justify-center overflow-hidden bg-[var(--panel)] px-8 py-16 text-center"
      style={{ color: GOLD }}
    >
      <span
        className="vn-songhy-pattern pointer-events-none absolute inset-0"
        aria-hidden
      />
      <span
        className="pointer-events-none absolute inset-3 border border-current/50"
        aria-hidden
      />
      <span
        className="pointer-events-none absolute inset-[18px] border border-current/25"
        aria-hidden
      />
      <Cloud className="absolute left-4 top-5 w-24 opacity-70" />
      <Cloud className="absolute bottom-5 right-4 w-24 -scale-x-100 opacity-70" />
      {/* Hoa nằm dưới chữ: vẽ trong khung đỏ thay vì lớp DecorHero chung (lớp đó đè lên tên) */}
      {t.decor && <DecorHero decor={t.decor} />}

      <div className="relative z-[4] flex w-full flex-col items-center">
        <Rise delay={0.1}>
          <p
            className={`${t.headingFont} text-[11px] font-semibold uppercase tracking-[0.45em]`}
          >
            {tx.ceremony}
          </p>
        </Rise>
        <Rise delay={0.3} className="relative mt-8 h-56 w-56 sm:h-64 sm:w-64">
          <span
            className="absolute -inset-3 rounded-full border-2 border-dashed border-current/60"
            aria-hidden
          />
          <Photo
            src={images[0]}
            className="h-full w-full rounded-full border-4 border-[#e8c77e] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.6)]"
          />
          <span
            className="absolute -bottom-6 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full border-2 border-[#e8c77e] bg-[var(--panel)] text-3xl font-bold"
            style={CJK}
            aria-hidden
          >
            囍
          </span>
        </Rise>

        <div className="mt-14 grid w-full max-w-sm grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Rise delay={0.7}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.35em]">
              {tx.groom}
            </p>
            <p
              className={`${t.nameFont} mt-1 text-3xl leading-tight text-[#fff4dc]`}
            >
              {groomName}
            </p>
          </Rise>
          <span
            className="heartbeat text-5xl font-bold"
            style={CJK}
            aria-hidden
          >
            囍
          </span>
          <Rise delay={0.9}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.35em]">
              {tx.bride}
            </p>
            <p
              className={`${t.nameFont} mt-1 text-3xl leading-tight text-[#fff4dc]`}
            >
              {brideName}
            </p>
          </Rise>
        </div>
        <Rise delay={1.3} className="mt-10 w-full">
          <DateRow shortDate={shortDate} hf={t.headingFont} lang={lang} />
        </Rise>
        <Rise delay={1.6}>
          <p className="mt-7 text-xs font-semibold uppercase tracking-[0.35em] text-[#fff4dc]">
            {tx.hundredYears}
          </p>
        </Rise>
      </div>
    </header>
  );
}

export function CoverHero({
  template: t,
  groomName,
  brideName,
  shortDate,
  images,
  ornament,
  tx,
  lang,
}: HeroProps) {
  const { d, m, y } = dateParts(shortDate);
  return (
    <header className="await-open text-center">
      <div className="relative left-1/2 h-[88svh] w-screen -translate-x-1/2 overflow-hidden">
        <Photo
          src={images[0]}
          className="vn-cover-photo absolute inset-0 h-full w-full"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/5 to-black/75"
          aria-hidden
        />
        <Rise delay={0.2} className="absolute inset-x-0 top-0 pt-12 text-white">
          <p
            className={`${t.headingFont} op-on-dark text-xs font-semibold uppercase tracking-[0.55em]`}
          >
            {tx.invitation}
          </p>
        </Rise>
        <div className="absolute inset-x-0 bottom-0 px-6 pb-14 text-white">
          <h1
            className={`${t.nameFont} op-on-dark text-5xl leading-[1.15] sm:text-6xl`}
          >
            <AnimatedText text={groomName} delay={0.5} className="block" />
            <Rise delay={1} className="text-3xl">
              &amp;
            </Rise>
            <AnimatedText text={brideName} delay={1.2} className="block" />
          </h1>
          <Rise delay={1.7}>
            <p
              className={`${t.headingFont} op-on-dark mt-5 text-lg tracking-[0.45em]`}
            >
              {d}.{m}.{y}
            </p>
          </Rise>
        </div>
      </div>

      <section className="reveal pt-14">
        {ornament}
        <p
          className={`${t.headingFont} mt-6 text-[11px] font-semibold uppercase tracking-[0.45em] text-[var(--accent)]`}
        >
          {tx.invitationLetter}
        </p>
        <p className={`${t.nameFont} mt-3 text-4xl text-[var(--accent)]`}>
          Forever &amp; Always
        </p>
        <p
          className={`${t.headingFont} mx-auto mt-4 max-w-xs text-lg italic leading-relaxed text-[var(--muted)]`}
        >
          {tx.fromToday}
        </p>
        <div className="relative mx-auto mt-10 w-60 sm:w-64">
          <span
            className="absolute inset-0 translate-x-3 translate-y-3 border border-[var(--accent)]/60"
            aria-hidden
          />
          <Photo
            src={images[1] ?? images[0]}
            className="relative aspect-[4/5] w-full shadow-lg"
          />
        </div>
        <DateRow shortDate={shortDate} hf={t.headingFont} lang={lang} className="mt-12" />
      </section>
    </header>
  );
}
