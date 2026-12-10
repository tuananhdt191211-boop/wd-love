"use client";

import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";
import { SITE_LANG_COOKIE, switchHref, type SiteLang } from "@/lib/site-lang";

/**
 * Nút VI / EN của website: nhớ lựa chọn trong cookie (proxy đưa khách đã chọn English sang bản /en của trang tiếng Việt)
 * rồi mở bản ngôn ngữ kia của trang hiện tại, giữ ?query (VD ?next= khi đăng nhập) và #hash.
 */
export function SiteLangSwitch({ lang, className = "" }: { lang: SiteLang; className?: string }) {
  const path = usePathname();
  const go = (to: SiteLang) => (e: MouseEvent<HTMLAnchorElement>) => {
    document.cookie = `${SITE_LANG_COOKIE}=${to}; path=/; max-age=31536000; samesite=lax`;
    if (to === lang) return e.preventDefault();
    e.preventDefault();
    window.location.assign(switchHref(path, to) + window.location.search + window.location.hash);
  };
  const item = (to: SiteLang, label: string, title: string) => (
    <a
      href={switchHref(path, to)}
      hrefLang={to}
      lang={to}
      title={title}
      onClick={go(to)}
      aria-current={to === lang ? "true" : undefined}
      className={`rounded-full px-2.5 py-1 transition ${to === lang ? "bg-stone-900 text-white" : "text-stone-500 hover:text-stone-900"}`}
    >
      {label}
    </a>
  );
  return (
    <span role="group" aria-label="Language / Ngôn ngữ" className={`inline-flex shrink-0 rounded-full border border-stone-200 bg-white/80 p-0.5 text-[11px] font-bold tracking-wide ${className}`}>
      {item("vi", "VI", "Tiếng Việt")}
      {item("en", "EN", "English")}
    </span>
  );
}
