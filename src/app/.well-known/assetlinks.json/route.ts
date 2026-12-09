/**
 * Xác minh tên miền cho app Google Play bọc bằng TWA (Trusted Web Activity): Android chỉ mở web toàn màn hình,
 * không thanh địa chỉ, khi file này liệt kê đúng tên gói và vân tay chứng chỉ ký app.
 * Đặt ANDROID_PACKAGE_NAME (vd. com.amoframe.app) và ANDROID_CERT_SHA256 (lấy trong Play Console → Toàn vẹn ứng dụng,
 * nhiều vân tay cách nhau bằng dấu phẩy) trong biến môi trường. Chưa đặt thì trả về danh sách rỗng.
 */
export function GET() {
  const pkg = process.env.ANDROID_PACKAGE_NAME?.trim();
  const prints = (process.env.ANDROID_CERT_SHA256 ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s));
  const body =
    pkg && prints.length
      ? [{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: pkg, sha256_cert_fingerprints: prints } }]
      : [];
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
