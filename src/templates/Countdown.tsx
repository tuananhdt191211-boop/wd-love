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

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Đếm ngược tới ngày cưới. Chỉ tính ở trình duyệt để tránh lệch giờ khi render server.
 * Hình dạng theo kiểu thân thiệp (.inv-cd trong bodies.css): cards = ô bo góc, suite = dải in chữ có vạch ngăn,
 * editorial = số lớn căn trái kiểu tạp chí, story = các ô nhỏ căn theo đường chỉ chương.
 * `nf` là font của số (font tiêu đề của mẫu).
 */
export function Countdown({ target, nf = "" }: { target: string; nf?: string }) {
  const [left, setLeft] = useState<ReturnType<typeof remaining> | null>(null);

  useEffect(() => {
    const t = new Date(target).getTime();
    const tick = () => setLeft(remaining(t));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  if (left?.done) return null;

  const items = [
    [left ? String(left.days) : "–", "Ngày"],
    [left ? pad(left.hours) : "–", "Giờ"],
    [left ? pad(left.minutes) : "–", "Phút"],
    [left ? pad(left.seconds) : "–", "Giây"],
  ] as const;

  return (
    <div className="inv-cd" role="timer" aria-live="off">
      {items.map(([value, label]) => (
        <div key={label} className="inv-cd-item">
          <span className={`inv-cd-num ${nf}`}>
            <span key={value} className="tick inline-block">
              {value}
            </span>
          </span>
          <span className="inv-cd-label">{label}</span>
        </div>
      ))}
    </div>
  );
}
