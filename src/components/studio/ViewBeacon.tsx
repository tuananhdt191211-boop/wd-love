"use client";

import { useEffect } from "react";

/** Gửi một lượt xem Studio (sau khi người xem ở lại một chút); server tự chống đếm trùng trong ngày */
export function sendView(target: { albumId: string } | { mediaId: string }) {
  try {
    void fetch("/api/studio/view", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(target), keepalive: true });
  } catch {
    // Lượt xem không quan trọng tới mức báo lỗi
  }
}

/** Đặt trong trang album: đếm 1 lượt xem album khi khách ở lại 3 giây */
export function ViewBeacon({ albumId }: { albumId: string }) {
  useEffect(() => {
    const t = setTimeout(() => sendView({ albumId }), 3000);
    return () => clearTimeout(t);
  }, [albumId]);
  return null;
}
