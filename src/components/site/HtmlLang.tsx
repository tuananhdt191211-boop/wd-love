"use client";

import { useEffect } from "react";

/** Đặt <html lang> khi chuyển trang trong app (lần tải đầu đã có script trong layout gốc); rời khỏi /en thì trả về "vi" */
export function HtmlLang({ lang }: { lang: string }) {
  useEffect(() => {
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.lang = "vi";
    };
  }, [lang]);
  return null;
}
