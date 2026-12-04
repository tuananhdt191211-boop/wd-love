"use client";

import { useEffect, useRef, useState } from "react";

/** Sự kiện phát ra khi khách bấm "Mở thiệp": lúc đó trình duyệt cho phép tự phát nhạc */
export const OPEN_EVENT = "invitation:open";

export function MusicPlayer({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const start = () => {
      audio.current?.play().catch(() => {
        // Trình duyệt chặn tự phát: khách tự bấm nút nhạc
      });
    };
    window.addEventListener(OPEN_EVENT, start);
    return () => window.removeEventListener(OPEN_EVENT, start);
  }, []);

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  };

  return (
    <>
      <audio
        ref={audio}
        src={src}
        loop
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Tắt nhạc" : "Bật nhạc"}
        className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)] text-xl text-[var(--surface)] shadow-lg transition hover:scale-105"
      >
        <span className={playing ? "spin-slow" : ""}>{playing ? "♫" : "🔇"}</span>
      </button>
    </>
  );
}
