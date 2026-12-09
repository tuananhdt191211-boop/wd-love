"use client";

import { useSyncExternalStore } from "react";

/*
 * Một <audio> nghe thử dùng chung cho cả trang (kho nhạc, nhạc của bạn, kết quả Jamendo):
 * bấm nghe bài khác thì bài đang phát tự dừng.
 */
let audio: HTMLAudioElement | null = null;
let current: string | null = null;
const subs = new Set<() => void>();

function set(key: string | null) {
  current = key;
  subs.forEach((f) => f());
}

/** Bấm lần nữa vào bài đang phát thì dừng */
export function togglePreview(key: string, src: string) {
  audio ??= new Audio();
  const a = audio;
  if (current === key) {
    a.pause();
    return set(null);
  }
  a.src = src;
  a.onended = () => set(null);
  a.play().catch(() => current === key && set(null));
  set(key);
}

export function stopPreview() {
  audio?.pause();
  if (current) set(null);
}

/** Khóa của bài đang nghe thử (null = không phát) */
export function usePreview() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => current,
    () => null,
  );
}
