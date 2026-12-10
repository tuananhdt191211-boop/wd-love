"use client";

import { useSyncExternalStore } from "react";
import type { SiteLang } from "@/lib/site-lang";
import type { L } from "./T";

/*
 * Ngôn ngữ giao diện ở client, cho chỗ không dùng được <T> (placeholder, aria-label, title, <option>, confirm()).
 * Đọc <html data-lang> (đặt trước khi vẽ bởi SITE_LANG_SCRIPT) và theo dõi khi nút VI / EN đổi nó.
 * Lúc hydrate trả "vi" như server rồi cập nhật ngay, nên bản tiếng Anh của các thuộc tính đổi sau một khung hình.
 */

function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-lang"] });
  return () => mo.disconnect();
}

const read = (): SiteLang => (document.documentElement.getAttribute("data-lang") === "en" ? "en" : "vi");

export function useSiteLang(): SiteLang {
  return useSyncExternalStore(subscribe, read, () => "vi");
}

/** Hàm chọn chữ theo ngôn ngữ hiện tại: tr({vi, en}) hoặc tr("Tiếng Việt", "English") */
export function useTr() {
  const lang = useSiteLang();
  return (a: L | string, b?: string) => (typeof a === "string" ? (lang === "en" ? (b ?? a) : a) : a[lang]);
}
