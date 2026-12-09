"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Câu thông báo cho mã ?loi= mà /api/auth/{provider}/callback gửi về trang đăng nhập */
const MESSAGES: Record<string, string> = {
  "chua-bat": "Đăng nhập bằng Google/Facebook chưa được bật. Bạn dùng email và mật khẩu nhé.",
  huy: "Bạn đã hủy đăng nhập. Thử lại hoặc dùng email nhé.",
  "het-han": "Phiên đăng nhập đã hết hạn. Vui lòng bấm lại nút đăng nhập.",
  loi: "Chưa kết nối được tài khoản. Vui lòng thử lại sau ít phút.",
  khoa: "Tài khoản đã bị khóa. Vui lòng liên hệ hỗ trợ.",
  admin: "Tài khoản quản trị chỉ đăng nhập bằng mật khẩu tại trang quản trị.",
  nhieu: "Bạn thao tác quá nhiều, vui lòng thử lại sau.",
};

/** Đọc ?loi= từ location (giữ trang đăng nhập tĩnh, giống useNextParam) */
export function useOAuthError() {
  const code = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get("loi") ?? "",
    () => "",
  );
  return code ? (MESSAGES[code] ?? MESSAGES.loi) : undefined;
}
