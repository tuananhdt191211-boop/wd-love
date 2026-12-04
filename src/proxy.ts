import { NextResponse, type NextRequest } from "next/server";

/**
 * Kiểm tra lạc quan: không có cookie phiên thì chuyển về trang đăng nhập ngay (HTTP 307).
 * Đây KHÔNG phải lớp bảo mật chính: quyền truy cập thật được kiểm tra trong src/lib/dal.ts.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/dang-nhap") return NextResponse.next();
  if (!request.cookies.has("session")) {
    const url = new URL(pathname.startsWith("/admin") ? "/admin/dang-nhap" : "/dang-nhap", request.url);
    // Đăng nhập xong quay lại đúng trang đang định vào (VD /quan-ly/tao-moi?mau=...)
    url.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/quan-ly/:path*", "/admin/:path*", "/xem-truoc"],
};
