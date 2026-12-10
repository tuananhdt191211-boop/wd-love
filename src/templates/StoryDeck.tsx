"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type TouchEvent } from "react";
import { useInvText } from "./InvLang";

/** Phần tử khách bấm để làm việc khác: chạm vào đó không lật tấm */
const INTERACTIVE = "a, button, input, textarea, select, label, iframe, audio, video, [role=dialog], [data-no-tap]";
/** LivePreview (form sửa thiệp) phát sự kiện này kèm id mục: lật tới tấm chứa mục đó */
const SECTION_EVENT = "invitation:section";

/**
 * Thân thiệp "deck": xem từng tấm như story. Chỉ tấm đang xem được tương tác (các tấm khác `inert`).
 * Chuyển tấm: vuốt ngang, chạm mép trái/phải của tấm, phím mũi tên, nút ‹ › hoặc bấm vào thanh tiến trình.
 * Tấm dài (form xác nhận, sổ lưu bút) cuộn bên trong tấm. Hiệu ứng ở story.css (sd-*).
 */
export function StoryDeck({ labels, cards }: { labels: string[]; cards: ReactNode[] }) {
  const tx = useInvText();
  const [index, setIndex] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const n = cards.length;

  const go = (k: number) => setIndex(Math.max(0, Math.min(n - 1, k)));

  // Mở lại một tấm dài: luôn bắt đầu từ đầu tấm
  useEffect(() => {
    refs.current[index]?.scrollTo?.({ top: 0 });
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as Element | null)?.closest?.("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") setIndex((i) => Math.min(n - 1, i + 1));
      if (e.key === "ArrowLeft" || e.key === "PageUp") setIndex((i) => Math.max(0, i - 1));
    };
    const onSection = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id === "top") return setIndex(0);
      const card = document.getElementById(id)?.closest<HTMLElement>("[data-card]");
      if (card) setIndex(Number(card.dataset.card));
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(SECTION_EVENT, onSection);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(SECTION_EVENT, onSection);
    };
  }, [n]);

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element;
    if (target.closest(INTERACTIVE) || window.getSelection()?.toString()) return;
    const card = refs.current[index];
    if (!card) return;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    if (x < 0.28) go(index - 1);
    else if (x > 0.72) go(index + 1);
  };
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(index + (dx < 0 ? 1 : -1));
  };

  return (
    <div className="sd-deck">
      <div className="sd-top">
        <div className="sd-progress" role="tablist" aria-label={tx.deckCards}>
          {labels.map((label, k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={k === index}
              aria-label={tx.deckCard(k + 1, label)}
              onClick={() => go(k)}
              className="sd-seg"
              data-state={k < index ? "done" : k === index ? "active" : undefined}
            >
              <span />
            </button>
          ))}
        </div>
        <div className="sd-bar">
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label={tx.deckPrev} className="sd-arrow">
            ‹
          </button>
          <p className="sd-label" aria-live="polite">
            <span className="tabular-nums">
              {String(index + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
            </span>
            <span className="mx-2 opacity-50">·</span>
            {labels[index]}
          </p>
          <button type="button" onClick={() => go(index + 1)} disabled={index === n - 1} aria-label={tx.deckNext} className="sd-arrow">
            ›
          </button>
        </div>
      </div>

      <div className="sd-stack" onClick={onClick} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {cards.map((card, k) => (
          <section
            key={k}
            data-card={k}
            data-active={k === index ? "" : undefined}
            aria-hidden={k !== index}
            inert={k !== index}
            aria-label={labels[k]}
            className="sd-card"
            style={{ "--dir": k < index ? -1 : 1 } as CSSProperties}
          >
            {/* Giấy mép xé là lớp nền riêng: mask không cắt hộp thoại (hộp quà, xem ảnh) mở từ trong tấm */}
            <div className="sd-paper eu-paper eu-deckle" aria-hidden />
            <div
              ref={(el) => {
                refs.current[k] = el;
              }}
              className="sd-scroll"
            >
              <div className="sd-inner">{card}</div>
            </div>
          </section>
        ))}
      </div>

      {index < n - 1 && (
        <p className="sd-hint" aria-hidden>
          {tx.deckSwipe}
        </p>
      )}
    </div>
  );
}
