import type { ReactNode } from "react";
import { SITE_TEXT, type SiteLang } from "@/lib/site-lang";

/**
 * Câu chữ hai ngôn ngữ của giao diện site (nút VI / EN đổi cả trang ngay, không tải lại).
 * Render cả hai bản; CSS ở cuối globals.css ẩn bản không dùng theo <html data-lang> (script SITE_LANG_SCRIPT đặt trước khi vẽ,
 * từ cookie site_lang). Không đọc cookie trên server, nên trang tĩnh / "use cache" vẫn giữ nguyên.
 * Dùng được ở server lẫn client. Thuộc tính (placeholder, aria-label, title, <option>) không chứa được thẻ: dùng useSiteLang()
 * trong client component (src/components/useSiteLang.ts), hoặc chữ ở server action: getSiteLang() (src/lib/site-lang-server.ts).
 * `lang`: trang đã cố định một ngôn ngữ (bản /en) thì chỉ in đúng bản đó.
 */
export function T({ vi, en, lang }: { vi: ReactNode; en: ReactNode; lang?: SiteLang }) {
  if (lang) return <>{lang === "en" ? en : vi}</>;
  return (
    <>
      <span data-l="vi">{vi}</span>
      <span data-l="en">{en}</span>
    </>
  );
}

/** Một câu hai ngôn ngữ trong dữ liệu (menu, danh mục…) */
export type L = { vi: string; en: string };

/** In một L: cả hai bản (theo nút VI / EN) hoặc đúng một bản khi đã biết ngôn ngữ */
export function TL({ t, lang }: { t: L; lang?: SiteLang }) {
  return <T vi={t.vi} en={t.en} lang={lang} />;
}

/** Chữ dùng chung trong SITE_TEXT (Đăng nhập, Mẫu thiệp…) */
export function S({ k, lang }: { k: keyof (typeof SITE_TEXT)["vi"]; lang?: SiteLang }) {
  return <T vi={SITE_TEXT.vi[k]} en={SITE_TEXT.en[k]} lang={lang} />;
}
