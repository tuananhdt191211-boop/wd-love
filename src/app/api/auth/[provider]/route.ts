import { NextResponse, type NextRequest } from "next/server";
import { FLOW_COOKIE, FLOW_MAX_AGE, authUrl, credentials, isProvider } from "@/lib/oauth";
import { clientIp, hit } from "@/lib/rate-limit";
import { loginError } from "../shared";

/** Bắt đầu đăng nhập bằng Google/Facebook: đặt cookie oauth_flow rồi chuyển sang trang đồng ý của nhà cung cấp. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/auth/[provider]">) {
  const { provider } = await ctx.params;
  const next = req.nextUrl.searchParams.get("next") ?? "";
  if (!isProvider(provider)) return loginError(req, "loi", next);
  if (!hit(`oauth:${await clientIp()}`, 30, 10 * 60_000)) return loginError(req, "nhieu", next);

  const cred = await credentials(provider);
  if (!cred) return loginError(req, "chua-bat", next);

  const { url, cookie } = await authUrl(provider, cred.id, next.slice(0, 500));
  const res = NextResponse.redirect(url);
  res.cookies.set(FLOW_COOKIE, cookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // lax: cookie vẫn được gửi khi nhà cung cấp chuyển hướng (GET cấp cao nhất) về callback
    sameSite: "lax",
    path: "/api/auth",
    maxAge: FLOW_MAX_AGE,
  });
  return res;
}
