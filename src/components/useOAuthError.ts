"use client";

import { useSyncExternalStore } from "react";
import { OAUTH_ERRORS } from "@/lib/auth-text";
import type { SiteLang } from "@/lib/site-lang";

const subscribe = () => () => {};


/** Đọc ?loi= từ location (giữ trang đăng nhập tĩnh, giống useNextParam) */
export function useOAuthError(lang: SiteLang = "vi") {
  const MESSAGES = OAUTH_ERRORS[lang];
  const code = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get("loi") ?? "",
    () => "",
  );
  return code ? (MESSAGES[code] ?? MESSAGES.loi) : undefined;
}
