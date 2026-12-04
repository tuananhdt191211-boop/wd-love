"use client";

import { useEffect, useState } from "react";

function remaining(target: number) {
  const diff = Math.max(0, target - Date.now());
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor(diff / 3_600_000) % 24,
    minutes: Math.floor(diff / 60_000) % 60,
    seconds: Math.floor(diff / 1000) % 60,
    done: diff === 0,
  };
}

/** Đếm ngược tới ngày cưới. Chỉ tính ở trình duyệt để tránh lệch giờ khi render server. */
export function Countdown({ target }: { target: string }) {
  const [left, setLeft] = useState<ReturnType<typeof remaining> | null>(null);

  useEffect(() => {
    const t = new Date(target).getTime();
    const tick = () => setLeft(remaining(t));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  if (!left || left.done) return null;

  const items = [
    [left.days, "Ngày"],
    [left.hours, "Giờ"],
    [left.minutes, "Phút"],
    [left.seconds, "Giây"],
  ] as const;

  return (
    <div className="mt-8 flex justify-center gap-3">
      {items.map(([value, label]) => (
        <div key={label} className="w-16 rounded-xl bg-[var(--surface)] py-3 shadow-sm">
          <div className="text-2xl tabular-nums text-[var(--accent)]">
            <span key={value} className="tick inline-block">
              {value}
            </span>
          </div>
          <div className="text-xs text-[var(--muted)]">{label}</div>
        </div>
      ))}
    </div>
  );
}
