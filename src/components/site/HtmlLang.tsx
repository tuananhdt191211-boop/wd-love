"use client";

import { useEffect } from "react";
import { SITE_LANG_COOKIE } from "@/lib/site-lang";

/** Trang /en: đặt <html lang data-lang> khi chuyển trang trong app; rời khỏi /en thì trả về theo cookie của nút VI / EN */
export function HtmlLang({ lang }: { lang: string }) {
  useEffect(() => {
    const d = document.documentElement;
    d.lang = lang;
    d.setAttribute("data-lang", lang);
    return () => {
      const back = new RegExp(`(^|; )${SITE_LANG_COOKIE}=en(;|$)`).test(document.cookie) ? "en" : "vi";
      d.lang = back;
      d.setAttribute("data-lang", back);
    };
  }, [lang]);
  return null;
}
