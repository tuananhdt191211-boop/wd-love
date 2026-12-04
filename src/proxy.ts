import { NextResponse, type NextRequest } from "next/server";

/**
 * Kiểm tra lạc quan: không có cookie phiên thì chuyển về trang đăng nhập ngay (HTTP 307).
 * Đây KHÔNG phải lớp bảo mật chính: quyền truy cập thật được kiểm tra trong src/lib/dal.ts.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/dang-nhap") return NextResponse.next();
  if (!request.cookies.has("session")) {
    const login = pathname.startsWith("/admin") ? "/admin/dang-nhap" : "/dang-nhap";
    return NextResponse.redirect(new URL(login, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/quan-ly/:path*", "/admin/:path*"],
};
