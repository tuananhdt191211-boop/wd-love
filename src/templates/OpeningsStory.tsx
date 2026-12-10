"use client";

import { BreakableSeal } from "./Europe";
import { useOpening, type OpeningProps } from "./Opening";
import { useInvText } from "./InvLang";

/**
 * Màn mở "gatefold": phong bì hai cánh khép giữa trên nền nhung tối. Mép giữa hai cánh cắt lượn sóng,
 * mặt cánh dập nổi cành hoa (vẽ SVG, đổ sáng/tối như in nổi), con dấu sáp niêm ngay đường khép.
 * Chạm con dấu: sáp nứt đôi, hai cánh mở sang hai bên như cửa, tấm thiệp bên trong tiến ra giữa,
 * rồi cả màn mờ đi. Dùng useOpening (khóa cuộn, phát OPEN_EVENT ngay trong cú chạm để phát nhạc).
 * Mọi class có tiền tố gf- (story.css); dưới "giảm chuyển động" chỉ còn mờ dần.
 */
export function Gatefold(props: OpeningProps) {
  const tx = useInvText();
  const { headingFont, nameFont, groomName, brideName, dateText, guestName } = props;
  const { stage, open } = useOpening(2700, 3500);
  if (stage === "open") return null;
  const last = (n: string) => n.trim().split(/\s+/).pop() ?? n;

  return (
    <div
      className={`gf-screen op-on-dark op-fit fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-6 text-center text-white transition-opacity duration-700 ${
        stage !== "closed" ? "is-open" : ""
      } ${stage === "leaving" ? "opacity-0" : ""}`}
    >
      <div className="gf-leave relative">
        <p className={`${headingFont} gf-in text-[11px] font-semibold uppercase tracking-[0.45em] opacity-80`}>{tx.invitation}</p>
      </div>

      <div className="gf-stage gf-in relative mt-8" style={{ animationDelay: "0.15s" }}>
        {/* Tấm thiệp nằm trong phong bì, lộ ra khi hai cánh mở */}
        <div className="gf-card eu-paper absolute inset-[5%] flex flex-col items-center justify-center text-[var(--text)]">
          <span className="absolute inset-2 border border-[color-mix(in_oklab,var(--accent)_35%,transparent)]" aria-hidden />
          <p className={`${headingFont} text-[9px] font-semibold uppercase tracking-[0.4em] text-[var(--muted)]`}>Save the date</p>
          <p className={`${nameFont} mt-3 text-4xl leading-tight text-[var(--accent)]`}>{last(groomName)}</p>
          <p className={`${nameFont} text-2xl leading-none opacity-60`}>&amp;</p>
          <p className={`${nameFont} text-4xl leading-tight text-[var(--accent)]`}>{last(brideName)}</p>
          <p className={`${headingFont} mt-4 text-[10px] font-semibold tracking-[0.35em] text-[var(--muted)]`}>{dateText}</p>
        </div>

        <div className="gf-flap gf-flap-l" aria-hidden>
          <div className="gf-face eu-paper">
            <Emboss />
          </div>
        </div>
        <div className="gf-flap gf-flap-r" aria-hidden>
          <div className="gf-face eu-paper">
            <Emboss mirror />
          </div>
        </div>

        <button type="button" onClick={open} aria-label={tx.breakSeal} className="gf-seal cursor-pointer">
          <span className="eu-halo" />
          <span className="eu-halo" />
          <BreakableSeal
            id="gf-seal"
            groomName={groomName}
            brideName={brideName}
            font={headingFont}
            design={props.sealDesign}
            finish={props.sealFinish}
            className="h-full w-full"
          />
        </button>
      </div>

      <div className="gf-leave relative">
        <p className={`${headingFont} gf-in mt-9 text-lg uppercase tracking-[0.3em]`} style={{ animationDelay: "0.6s" }}>
          <span className="whitespace-nowrap">{groomName}</span>
          <span className={`${nameFont} mx-3 text-3xl normal-case tracking-normal`}>&amp;</span>
          <span className="whitespace-nowrap">{brideName}</span>
        </p>
        <div className="gf-in mt-5" style={{ animationDelay: "0.8s" }}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] opacity-80">{tx.invited}</p>
          <p className={`${nameFont} mt-1 text-3xl`}>{guestName || tx.dearGuest}</p>
        </div>
        <p className="gf-in pulse-text mt-6 text-[11px] font-semibold uppercase tracking-[0.3em] opacity-80" style={{ animationDelay: "1s" }}>
          {tx.tapWaxSeal}
        </p>
      </div>
    </div>
  );
}

/**
 * Cành hoa dập nổi trên một cánh phong bì: cùng màu giấy, chỉ hiện nhờ viền sáng trên trái và bóng dưới phải
 * (story.css .gf-emboss). Tự vẽ: thân cong, lá thuôn, hoa năm cánh và nụ.
 */
function Emboss({ mirror }: { mirror?: boolean }) {
  const leaf = (x: number, y: number, r: number, s = 1) => (
    <path
      key={`${x}-${y}`}
      d="M0 0 C 6 -7 18 -7 26 0 C 18 7 6 7 0 0 Z"
      transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}
    />
  );
  const flower = (x: number, y: number, s: number) => (
    <g key={`f${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} rx="6" ry="11" transform={`rotate(${a}) translate(0 -10)`} />
      ))}
      <circle r="4.5" className="gf-emboss-core" />
    </g>
  );
  return (
    <svg
      viewBox="0 0 120 320"
      preserveAspectRatio="xMidYMid slice"
      className="gf-emboss absolute inset-0 h-full w-full"
    >
      {/* Lật bằng transform trong SVG để bóng đổ (filter) vẫn rơi cùng một hướng ở cả hai cánh */}
      <g fill="currentColor" transform={mirror ? "translate(120 0) scale(-1 1)" : undefined}>
        <path d="M18 312 C 40 250 22 210 52 160 C 78 118 60 70 88 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M44 182 C 62 176 74 186 84 202" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M70 96 C 52 92 40 100 30 114" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        {leaf(30, 262, -70, 1.1)}
        {leaf(34, 240, -150, 1)}
        {leaf(46, 200, -40, 1)}
        {leaf(56, 140, -120, 0.9)}
        {leaf(72, 110, -50, 0.9)}
        {leaf(78, 60, -130, 0.8)}
        {leaf(84, 40, -60, 0.8)}
        {flower(86, 206, 1.15)}
        {flower(28, 116, 1)}
        {flower(88, 20, 0.85)}
        <ellipse cx="62" cy="168" rx="4" ry="7" transform="rotate(30 62 168)" />
        <ellipse cx="20" cy="290" rx="4" ry="7" transform="rotate(-20 20 290)" />
      </g>
    </svg>
  );
}
