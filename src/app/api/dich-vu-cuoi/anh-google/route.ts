import { NextResponse, type NextRequest } from "next/server";
import { PHOTO_NAME_RE, placePhotoUri } from "@/lib/google-places";
import { clientIp, hit } from "@/lib/rate-limit";

/**
 * Ảnh địa điểm Google Maps cho thẻ studio / tiệm váy / tiệm vest: đổi tên ảnh (?n=places/…/photos/…)
 * thành link ảnh thật và chuyển hướng tới đó. Khóa API không bao giờ ra trình duyệt.
 * Mỗi lượt lấy link tính tiền (Place Photos), nên link được cache 1 ngày ở server và trình duyệt / CDN
 * và mỗi IP bị giới hạn số lần.
 */
export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get("n") ?? "";
  if (!PHOTO_NAME_RE.test(name)) return new NextResponse(null, { status: 400 });
  if (!hit(`gphoto:${await clientIp()}`, 150, 10 * 60_000)) return new NextResponse(null, { status: 429 });
  const uri = await placePhotoUri(name);
  if (!uri) return new NextResponse(null, { status: 404, headers: { "Cache-Control": "public, max-age=600" } });
  return NextResponse.redirect(uri, { status: 302, headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400" } });
}
