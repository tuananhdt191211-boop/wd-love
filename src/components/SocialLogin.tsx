import { connection } from "next/server";
import { PROVIDERS, credentials, type Provider } from "@/lib/oauth";
import { SocialButtons } from "./SocialButtons";
import type { SiteLang } from "@/lib/site-lang";

/**
 * Nút "Tiếp tục với Google / Facebook" trên trang đăng nhập/đăng ký. Đặt trong <Suspense>:
 * đọc cấu hình mỗi request (connection) để nhà cung cấp nào admin chưa nhập khóa thì nút đó không hiện.
 */
export async function SocialLogin({ mode, lang = "vi" }: { mode: "login" | "signup"; lang?: SiteLang }) {
  await connection();
  const enabled: Provider[] = [];
  for (const p of PROVIDERS) if (await credentials(p)) enabled.push(p);
  if (!enabled.length) return null;
  return <SocialButtons providers={enabled} mode={mode} lang={lang} />;
}
