import type { CSSProperties, ReactNode } from "react";
import { monthGrid } from "@/lib/calendar";
import { AnimatedText } from "./AnimatedText";
import { Photo, type HeroProps } from "./Heroes";
import { dateParts } from "./HeroesVN";
import { monthIn } from "./i18n";

/**
 * Bốn bố cục bìa (CSS trong modern.css, lớp md-*):
 * - seoul: tạp chí cưới Hàn Quốc: ảnh dọc lớn viền trắng hé dần, chữ dọc bên mép ảnh, tên serif mảnh căn trái
 * - scrapbook: sổ tay: ảnh polaroid dán băng keo washi xếp chồng, nét vẽ tay, tem ngày đóng dấu
 * - boarding: vé máy bay: mã "sân bay" là tên hai người, các ô chuyến bay / ngày / giờ / cổng, cuống vé có mã vạch
 * - filmcal: dải phim 35mm trôi ngang qua màn hình và tờ lịch tháng khoanh tay ngày cưới
 * Gốc mỗi hero có "await-open": animation chỉ chạy sau khi khách mở thiệp.
 */

function Rise({ delay, children, className = "", style }: { delay: number; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`fade-up ${className}`} style={{ animationDelay: `${delay}s`, ...style }}>
      {children}
    </div>
  );
}

function ScrollCue({ className = "", label }: { className?: string; label: string }) {
  return (
    <div className={`md-cue mt-10 flex flex-col items-center gap-2 text-[10px] uppercase tracking-[0.4em] opacity-75 ${className}`} aria-hidden>
      {label}
      <span className="md-cue-line h-10 w-px bg-current" />
    </div>
  );
}

/* ───────────── Tạp chí Hàn Quốc ───────────── */

function SeoulHero({ template: t, groomName, brideName, shortDate, images, timeText, tx, lang }: HeroProps) {
  const { d, m, y, wd } = dateParts(shortDate, lang);
  return (
    <header className="await-open md-seoul relative flex min-h-[100svh] flex-col pb-10 pt-6 text-left">
      <Rise delay={0.05} className={`${t.headingFont} flex items-center justify-between border-b border-current/25 pb-2 text-[9px] uppercase tracking-[0.45em]`}>
        <span>Vol. {y}</span>
        <span>The wedding issue</span>
        <span>No. {m}</span>
      </Rise>

      <div className="relative mt-5">
        <div className="md-unveil relative overflow-hidden bg-[var(--surface)] p-2 shadow-[0_30px_60px_-35px_rgba(0,0,0,0.45)]">
          <Photo src={images[0]} className="aspect-[4/5] w-full" />
          <span
            className={`${t.headingFont} md-vertical absolute right-5 top-6 text-[10px] uppercase tracking-[0.55em] text-white drop-shadow`}
          >
            Our wedding day · {d}.{m}.{y}
          </span>
        </div>
        <Rise delay={1.2} className={`${t.headingFont} absolute -bottom-6 left-4 bg-[var(--bg)] px-3 pt-1 text-5xl font-light leading-none`}>
          {m}/{d}
        </Rise>
      </div>

      <h1 className={`${t.nameFont} mt-12 text-[2.9rem] font-light leading-[1.05] sm:text-6xl`}>
        <AnimatedText text={groomName} delay={0.6} className="block" />
        <Rise delay={1} className={`${t.headingFont} my-1 text-base italic tracking-[0.2em] text-[var(--accent)]`}>
          and
        </Rise>
        <AnimatedText text={brideName} delay={1.2} className="block" />
      </h1>

      <Rise delay={1.6} className={`${t.headingFont} mt-8 grid grid-cols-3 border-y border-current/25 text-[10px] uppercase tracking-[0.25em]`}>
        <span className="py-3">
          <span className="block opacity-60">{tx.date}</span>
          {d}.{m}.{y}
        </span>
        <span className="border-x border-current/25 px-3 py-3">
          <span className="block opacity-60">{tx.weekday}</span>
          {wd}
        </span>
        <span className="px-3 py-3">
          <span className="block opacity-60">{tx.time}</span>
          {timeText ?? "—"}
        </span>
      </Rise>
      <ScrollCue label={tx.scrollDown} className="self-center" />
    </header>
  );
}

/* ───────────── Sổ tay scrapbook ───────────── */

function Taped({ children, className = "", tape = "top" }: { children: ReactNode; className?: string; tape?: "top" | "corner" }) {
  return (
    <div className={`md-polaroid absolute bg-white p-2 pb-8 shadow-[0_14px_24px_-12px_rgba(0,0,0,0.45)] ${className}`}>
      <span className={tape === "top" ? "md-tape md-tape-top" : "md-tape md-tape-corner"} aria-hidden />
      {children}
    </div>
  );
}

function ScrapbookHero({ template: t, groomName, brideName, shortDate, images, tx }: HeroProps) {
  const pic = (i: number) => images[i] ?? images[0] ?? null;
  return (
    <header className="await-open md-scrap relative flex min-h-[100svh] flex-col items-center justify-center py-12 text-center">
      <Rise delay={0.1} className="md-label relative -rotate-3 px-5 py-2">
        <span className={`${t.nameFont} text-2xl text-[var(--accent)]`}>save the date ♡</span>
      </Rise>

      <div className="relative mt-6 h-[25rem] w-full max-w-[22rem]">
        <Taped className="drop-in left-[12%] top-6 w-[68%] -rotate-[4deg]" tape="top">
          <Photo src={pic(0)} className="aspect-[4/5] w-full" />
          <span className={`${t.nameFont} absolute inset-x-0 bottom-1.5 text-lg text-stone-700`}>us ♥</span>
        </Taped>
        <Taped className="drop-in right-0 top-0 w-[38%] rotate-[9deg] [animation-delay:0.35s]" tape="corner">
          <Photo src={pic(1)} className="aspect-square w-full" />
        </Taped>
        <Taped className="drop-in bottom-2 left-0 w-[36%] -rotate-[11deg] [animation-delay:0.6s]" tape="corner">
          <Photo src={pic(2)} className="aspect-square w-full" />
        </Taped>
        {/* Nét vẽ tay: mũi tên, trái tim, ngôi sao */}
        <svg viewBox="0 0 120 80" className="draw absolute -right-2 bottom-6 w-28 text-[var(--accent)]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
          <path pathLength={1} d="M110 8 C 90 30, 70 52, 34 60" style={{ animationDelay: "1.1s" }} />
          <path pathLength={1} d="M34 60 l 9 -8 M34 60 l 11 3" style={{ animationDelay: "1.9s" }} />
          <path
            pathLength={1}
            d="M18 70 c -6 -6 -12 -2 -10 4 c 2 5 10 9 10 9 c 0 0 8 -4 10 -9 c 2 -6 -4 -10 -10 -4 z"
            style={{ animationDelay: "2.2s" }}
          />
        </svg>
      </div>

      <h1 className={`${t.nameFont} relative mt-6 text-5xl leading-[1.15]`}>
        <AnimatedText text={groomName} delay={0.9} />
        <span className="mx-2 text-[var(--accent)]">&amp;</span>
        <AnimatedText text={brideName} delay={1.3} />
        <svg viewBox="0 0 200 12" preserveAspectRatio="none" className="draw absolute -bottom-2 left-[10%] h-3 w-4/5 text-[var(--accent)]" aria-hidden>
          <path pathLength={1} d="M2 8 C 50 2, 100 11, 150 5 S 190 6, 198 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ animationDelay: "1.8s" }} />
        </svg>
      </h1>

      <Rise delay={2} className="md-stamp mt-9 rotate-[-8deg]">
        <span className={`${t.headingFont} block text-[9px] uppercase tracking-[0.35em]`}>Wedding day</span>
        <span className={`${t.headingFont} block text-xl font-semibold tracking-[0.15em]`}>{shortDate.replaceAll(" ", "")}</span>
      </Rise>
      <ScrollCue label={tx.scrollDown} />
    </header>
  );
}

/* ───────────── Vé máy bay ───────────── */

/**
 * Mã ba chữ như mã sân bay, bỏ dấu: "Nguyễn Văn Khang" -> "KHA";
 * tên gọi ngắn hơn 3 chữ cái thì thêm chữ đầu của tên đệm phía trước: "Thu Hà" -> "THA".
 */
function airportCode(name: string) {
  const words = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "D")
    .toUpperCase()
    .split(/\s+/)
    .map((w) => w.replace(/[^A-Z]/g, ""))
    .filter(Boolean);
  let code = (words.pop() ?? "").slice(0, 3);
  while (code.length < 3 && words.length) code = words.pop()![0] + code;
  return code.padEnd(3, "X");
}

function Field({ label, value, hf }: { label: string; value: string; hf: string }) {
  return (
    <div>
      <p className="text-[8px] font-semibold uppercase tracking-[0.3em] opacity-60">{label}</p>
      <p className={`${hf} mt-0.5 truncate text-base font-semibold`}>{value}</p>
    </div>
  );
}

function BoardingHero({ template: t, groomName, brideName, shortDate, images, timeText, venueName, tx }: HeroProps) {
  const { d, m, y } = dateParts(shortDate);
  const groomShort = groomName.trim().split(/\s+/).slice(-2).join(" ");
  const brideShort = brideName.trim().split(/\s+/).slice(-2).join(" ");
  return (
    <header className="await-open md-boarding relative flex min-h-[100svh] flex-col items-center justify-center py-12">
      <Rise delay={0.1} className={`${t.headingFont} text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--accent)]`}>
        {tx.flightInvite}
      </Rise>

      <div className="md-ticket relative mt-6 w-full max-w-sm overflow-hidden rounded-[1.4rem] bg-[var(--surface)] text-left shadow-[0_35px_60px_-30px_rgba(0,0,0,0.55)]">
        <div className={`${t.headingFont} flex items-center justify-between bg-[var(--accent)] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--surface)]`}>
          <span>✈ Love Airlines</span>
          <span>Boarding pass</span>
        </div>

        <div className="relative">
          <Photo src={images[0]} className="aspect-[16/10] w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
          <p className={`${t.nameFont} absolute bottom-3 left-5 text-3xl text-white drop-shadow`}>Just married</p>
        </div>

        <div className="px-5 pb-5 pt-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div>
              <p className={`${t.headingFont} text-4xl font-bold leading-none tracking-wider`}>{airportCode(groomName)}</p>
              <p className="mt-1 truncate text-xs opacity-75">{groomShort}</p>
            </div>
            <div className="relative flex w-20 items-center justify-center text-[var(--accent)]" aria-hidden>
              <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-current" />
              <span className="md-plane relative bg-[var(--surface)] px-1 text-lg">✈</span>
            </div>
            <div className="text-right">
              <p className={`${t.headingFont} text-4xl font-bold leading-none tracking-wider`}>{airportCode(brideName)}</p>
              <p className="mt-1 truncate text-xs opacity-75">{brideShort}</p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-x-3 gap-y-3">
            <Field label={tx.flight} value={`LV${y.slice(2)}${m}`} hf={t.headingFont} />
            <Field label={tx.date} value={`${d}.${m}.${y}`} hf={t.headingFont} />
            <Field label={tx.time} value={timeText ?? "--:--"} hf={t.headingFont} />
            <Field label={tx.gate} value="♥" hf={t.headingFont} />
            <Field label={tx.seat} value={tx.seatTable} hf={t.headingFont} />
            <Field label={tx.class} value={tx.classValue} hf={t.headingFont} />
          </div>
        </div>

        {/* Đường xé vé: hai khuyết tròn hai bên + nét đứt */}
        <div className="md-perf relative h-5" aria-hidden />

        <div className="md-stub flex items-center gap-4 px-5 pb-5 pt-1">
          <div className="min-w-0 flex-1">
            <p className="text-[8px] font-semibold uppercase tracking-[0.3em] opacity-60">{tx.destination}</p>
            <p className={`${t.headingFont} truncate text-sm font-semibold`}>{venueName ?? tx.ourParty}</p>
          </div>
          <div className="md-barcode relative h-10 w-28 shrink-0" aria-hidden>
            <span className="md-scan" />
          </div>
        </div>
      </div>
      <ScrollCue label={tx.scrollDown} />
    </header>
  );
}

/* ───────────── Dải phim + lịch tháng ───────────── */

const CAL_HEAD = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

function FilmCalHero({ template: t, groomName, brideName, shortDate, images, tx, lang }: HeroProps) {
  const { d, m, y } = dateParts(shortDate);
  const day = Number(d);
  // 12:00 giờ Việt Nam để vietnamParts trong monthGrid ra đúng tháng
  const cells = monthGrid(new Date(Date.UTC(Number(y), Number(m) - 1, day, 5)));
  const pics = images.length ? images : [null];
  const frames = Array.from({ length: 8 }, (_, i) => pics[i % pics.length]);

  return (
    <header className="await-open md-filmcal relative flex min-h-[100svh] flex-col justify-center py-12 text-center">
      <Rise delay={0.1} className={`${t.headingFont} text-[10px] uppercase tracking-[0.5em] text-[var(--accent)]`}>
        A love story · 35mm
      </Rise>

      {/* Dải phim tràn ngang màn hình, trôi chậm; nhân đôi khung để trôi liền mạch */}
      <div className="md-film relative left-1/2 mt-6 w-screen -translate-x-1/2 -rotate-2 overflow-hidden py-4" aria-hidden>
        <div className="md-film-roll flex w-max gap-3 px-3">
          {[...frames, ...frames].map((src, i) => (
            <div key={i} className="relative">
              <Photo src={src} className="md-frame h-32 w-44 sm:h-40 sm:w-56" />
              <span className="absolute -bottom-3.5 left-1 font-mono text-[8px] tracking-widest text-amber-300/80">
                {String((i % frames.length) + 1).padStart(2, "0")}A ▸
              </span>
            </div>
          ))}
        </div>
      </div>

      <h1 className={`${t.nameFont} mt-10 text-5xl leading-tight`}>
        <AnimatedText text={groomName} delay={0.5} />
        <span className="mx-2 text-[var(--accent)]">&amp;</span>
        <AnimatedText text={brideName} delay={0.9} />
      </h1>

      <Rise delay={1.3} className="mx-auto mt-8 w-full max-w-[17rem] rotate-1 bg-[var(--surface)] px-5 pb-5 pt-4 shadow-[0_24px_40px_-26px_rgba(0,0,0,0.55)]">
        <div className="md-calendar-rings" aria-hidden />
        <p className={`${t.headingFont} text-[10px] uppercase tracking-[0.4em] text-[var(--muted)]`}>{y}</p>
        <p className={`${t.headingFont} text-2xl`}>{monthIn(Number(m), lang)}</p>
        <div className="mt-3 grid grid-cols-7 gap-y-1 text-[11px]">
          {CAL_HEAD.map((w) => (
            <span key={w} className="pb-1 text-[9px] font-semibold uppercase opacity-60">
              {w}
            </span>
          ))}
          {cells.map((n, i) => (
            <span key={i} className={`relative flex aspect-square items-center justify-center ${n === day ? "font-bold text-[var(--accent)]" : ""}`}>
              {n ?? ""}
              {n === day && (
                <svg viewBox="0 0 40 40" className="draw absolute -inset-1.5 h-[calc(100%+12px)] w-[calc(100%+12px)] text-[var(--accent)]" aria-hidden>
                  <path
                    pathLength={1}
                    d="M21 5 C 33 5, 37 16, 35 24 C 32 34, 18 37, 10 32 C 3 27, 3 14, 11 8 C 15 5, 22 4, 27 6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    style={{ animationDelay: "2s" }}
                  />
                </svg>
              )}
            </span>
          ))}
        </div>
      </Rise>
      <ScrollCue label={tx.scrollDown} />
    </header>
  );
}

export { BoardingHero, FilmCalHero, ScrapbookHero, SeoulHero };
