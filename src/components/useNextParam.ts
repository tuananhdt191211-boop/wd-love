"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * Giá trị ?next= trên URL (trang định vào trước khi bị bắt đăng nhập).
 * Đọc thẳng từ location thay vì useSearchParams để trang đăng nhập vẫn prerender tĩnh được.
 * Server luôn kiểm tra lại bằng safeNext() trước khi chuyển hướng.
 */
export function useNextParam() {
  return useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get("next") ?? "",
    () => "",
  );
}
