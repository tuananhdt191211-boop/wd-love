import "server-only";
import { cookies } from "next/headers";
import { SITE_LANG_COOKIE, type SiteLang } from "./site-lang";

/**
 * Ngôn ngữ giao diện ở server (cookie của nút VI / EN), cho chữ do server action / route handler trả về.
 * Đọc cookie làm trang thành động: KHÔNG gọi trong component của trang tĩnh, dùng <T> thay vào đó.
 */
export async function getSiteLang(): Promise<SiteLang> {
  return (await cookies()).get(SITE_LANG_COOKIE)?.value === "en" ? "en" : "vi";
}

/** Chọn chữ theo ngôn ngữ của người đang gọi action */
export async function tr(vi: string, en: string) {
  return (await getSiteLang()) === "en" ? en : vi;
}
