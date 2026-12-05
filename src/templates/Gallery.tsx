"use client";
/* eslint-disable @next/next/no-img-element -- ảnh đã được nén/đổi cỡ sẵn khi tải lên */

import { useCallback, useEffect, useRef, useState } from "react";
import type { Template } from "./index";

/** Ảnh đã chuẩn bị URL ở server; null = ô trống minh họa (khi xem trước mẫu) */
export type GalleryPhoto = { sm: string; lg: string; width: number; height: number } | null;

type Props = { photos: GalleryPhoto[]; layout: Template["layout"]; captionFont: string };

export function Gallery({ photos, layout, captionFont }: Props) {
  const [open, setOpen] = useState<number | null>(null);
  const real = photos.filter((p): p is NonNullable<GalleryPhoto> => p !== null);
  const show = (i: number) => photos[i] && setOpen(real.indexOf(photos[i]));

  return (
    <>
      {layout === "cinema" ? (
        <Filmstrip photos={photos} onOpen={show} />
      ) : layout === "polaroid" || layout === "vintage" ? (
        <Polaroids photos={photos} onOpen={show} captionFont={captionFont} />
      ) : layout === "magazine" || layout === "deco" || layout === "split" || layout === "minimal" ? (
        <Editorial photos={photos} onOpen={show} />
      ) : layout === "forest" || layout === "oriental" || layout === "neon" || layout === "luxe" ? (
        <Coverflow photos={photos} onOpen={show} />
      ) : (
        <Masonry photos={photos} onOpen={show} />
      )}
      {open !== null && real.length > 0 && <Lightbox photos={real} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

type GridProps = { photos: GalleryPhoto[]; onOpen: (i: number) => void };

function Tile({ photo, onOpen, className = "" }: { photo: GalleryPhoto; onOpen: () => void; className?: string }) {
  if (!photo) {
    return (
      <div
        className={`flex items-center justify-center bg-[linear-gradient(135deg,color-mix(in_oklab,var(--accent)_35%,var(--surface)),var(--surface))] text-[var(--accent)] ${className}`}
      >
        <span className="text-center text-xs opacity-70">
          <span className="block text-2xl">♥</span>Ảnh cưới
        </span>
      </div>
    );
  }
  return (
    <button type="button" onClick={onOpen} className={`group overflow-hidden ${className}`}>
      <img
        src={photo.sm}
        alt=""
        loading="lazy"
        decoding="async"
        width={photo.width}
        height={photo.height}
        className="h-full w-full object-cover object-[50%_25%] transition duration-500 group-hover:scale-105"
      />
    </button>
  );
}

function Masonry({ photos, onOpen }: GridProps) {
  return (
    <div className="columns-2 gap-2 sm:columns-3">
      {photos.map((p, i) => (
        <Tile
          key={i}
          photo={p}
          onOpen={() => onOpen(i)}
          className={`pic-reveal mb-2 block w-full break-inside-avoid rounded-xl ${p ? "" : i % 3 === 0 ? "aspect-[3/4]" : "aspect-square"}`}
        />
      ))}
    </div>
  );
}

/** Dải phim cuộn ngang có lỗ răng cưa hai bên */
function Filmstrip({ photos, onOpen }: GridProps) {
  const holes = (
    <div className="flex gap-3 px-2 py-1.5" aria-hidden>
      {Array.from({ length: 40 }, (_, i) => (
        <span key={i} className="h-2.5 w-4 shrink-0 rounded-sm bg-[var(--bg)]" />
      ))}
    </div>
  );
  return (
    <div className="-mx-6 overflow-x-auto bg-black py-1 [scrollbar-width:none]">
      <div className="w-max">
        {holes}
        <div className="flex gap-3 px-3">
          {photos.map((p, i) => (
            <Tile key={i} photo={p} onOpen={() => onOpen(i)} className="aspect-[3/4] w-44 shrink-0 sm:w-52" />
          ))}
        </div>
        {holes}
      </div>
    </div>
  );
}

const TILT = ["-rotate-3", "rotate-2", "-rotate-1", "rotate-3", "-rotate-2", "rotate-1"];

function Polaroids({ photos, onOpen, captionFont }: GridProps & { captionFont: string }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
      {photos.map((p, i) => (
        <figure
          key={i}
          className={`${TILT[i % TILT.length]} relative bg-white p-2 pb-8 shadow-[0_8px_20px_rgba(0,0,0,0.15)] transition hover:z-10 hover:rotate-0 hover:scale-105`}
        >
          <span className="absolute -top-2 left-1/2 h-5 w-14 -translate-x-1/2 rotate-2 bg-[var(--accent)]/25" aria-hidden />
          <Tile photo={p} onOpen={() => onOpen(i)} className="pic-reveal block aspect-square w-full" />
          <figcaption className={`${captionFont} absolute inset-x-0 bottom-1.5 text-center text-lg text-stone-600`}>
            ♥
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/**
 * Carousel 3D kiểu coverflow: ảnh giữa nổi lên, hai bên xoay nghiêng lùi ra sau.
 * Tự chạy, dừng khi khách chạm; vuốt hoặc bấm ảnh bên cạnh để chuyển; bấm ảnh giữa để phóng to.
 */
function Coverflow({ photos, onOpen }: GridProps) {
  const [cur, setCur] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const n = photos.length;
  const go = useCallback((d: number) => setCur((c) => (c + d + n) % n), [n]);

  useEffect(() => {
    if (paused || n < 2) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = setInterval(() => go(1), 3800);
    return () => clearInterval(id);
  }, [paused, n, go]);

  return (
    <div className="-mx-6 select-none overflow-hidden py-4">
      <div
        className="relative mx-auto h-[23rem] max-w-md [perspective:1100px] sm:h-[26rem]"
        onTouchStart={(e) => {
          setPaused(true);
          touchX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touchX.current = null;
        }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {photos.map((p, i) => {
          // Khoảng cách vòng tròn ngắn nhất tới ảnh đang giữa: -2..2 hiển thị
          let off = i - cur;
          if (off > n / 2) off -= n;
          if (off < -n / 2) off += n;
          const abs = Math.abs(off);
          const visible = abs <= 2;
          return (
            <div
              key={i}
              className="absolute left-1/2 top-1/2 h-[19rem] w-56 transition-[transform,opacity,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-[22rem] sm:w-64"
              style={{
                transform: `translate(-50%, -50%) translateX(${off * 58}%) translateZ(${-abs * 140}px) rotateY(${-off * 32}deg)`,
                zIndex: 10 - abs,
                opacity: visible ? 1 - abs * 0.25 : 0,
                filter: abs ? `brightness(${1 - abs * 0.2})` : undefined,
                pointerEvents: visible ? "auto" : "none",
              }}
            >
              <Tile
                photo={p}
                onOpen={() => (off === 0 ? onOpen(i) : go(off))}
                className="block h-full w-full border-[6px] border-[var(--surface)] shadow-[0_18px_40px_rgba(0,0,0,0.35)]"
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-center gap-1.5">
        {photos.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Ảnh ${i + 1}`}
            onClick={() => setCur(i)}
            className={`h-1.5 rounded-full bg-[var(--accent)] transition-all ${i === cur ? "w-6" : "w-1.5 opacity-40"}`}
          />
        ))}
      </div>
    </div>
  );
}

/** Bố cục báo chí: ảnh lớn xen ảnh nhỏ */
function Editorial({ photos, onOpen }: GridProps) {
  return (
    <div className="grid grid-cols-6 gap-2">
      {photos.map((p, i) => {
        const big = i % 5 === 0;
        return (
          <Tile
            key={i}
            photo={p}
            onOpen={() => onOpen(i)}
            className={`pic-reveal ${big ? "col-span-6 aspect-[16/10]" : i % 5 <= 2 ? "col-span-3 aspect-square" : "col-span-3 aspect-[4/5]"}`}
          />
        );
      })}
    </div>
  );
}

function Lightbox({
  photos,
  start,
  onClose,
}: {
  photos: NonNullable<GalleryPhoto>[];
  start: number;
  onClose: () => void;
}) {
  const [i, setI] = useState(start);
  const touchX = useRef<number | null>(null);
  const go = useCallback((d: number) => setI((n) => (n + d + photos.length) % photos.length), [photos.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  return (
    <div
      role="dialog"
      aria-modal
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95"
      onClick={onClose}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <img
        key={i}
        src={photos[i].lg}
        alt=""
        className="max-h-[90vh] max-w-[94vw] animate-[reveal-in_0.35s_ease-out] object-contain"
        onClick={(e) => e.stopPropagation()}
      />
      <p className="absolute top-4 left-1/2 -translate-x-1/2 text-sm text-white/80">
        {i + 1} / {photos.length}
      </p>
      <button type="button" aria-label="Đóng" className="absolute top-3 right-4 text-3xl text-white" onClick={onClose}>
        ×
      </button>
      {photos.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Ảnh trước"
            className="absolute left-2 top-1/2 -translate-y-1/2 p-3 text-4xl text-white/80 hover:text-white"
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Ảnh sau"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-3 text-4xl text-white/80 hover:text-white"
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
          >
            ›
          </button>
        </>
      )}
    </div>
  );
}
