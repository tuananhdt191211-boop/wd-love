/** Tên thương hiệu: đổi ở đây là đổi toàn bộ web. */
export const SITE_NAME = "Amoframe";

/** Hai nửa của chữ logo ("amo" nghiêng có chân + "frame" không chân), ghép lại phải ra SITE_NAME. */
export const LOGO_PARTS = ["amo", "frame"] as const;

/** Múi giờ hiển thị/nhập ngày cưới. */
export const TIME_ZONE = "Asia/Ho_Chi_Minh";

/** Địa chỉ gốc của web (dùng cho link tuyệt đối và mã QR). Đặt SITE_URL trong .env khi chạy thật. */
export function siteUrl() {
  return (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
