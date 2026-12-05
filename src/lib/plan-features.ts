import type { Plan } from "@/generated/prisma/enums";
import { TEMPLATES } from "@/templates";
import { PLANS } from "./plans";
import { SITE_NAME } from "./site";

/** Các dòng quyền lợi hiển thị cho từng gói (trang chủ, trang nâng cấp). Lấy số liệu từ PLANS để luôn khớp. */
export function planFeatures(plan: Plan): string[] {
  const p = PLANS[plan];
  const photos = `Album tối đa ${p.maxPhotos.toLocaleString("vi-VN")} ảnh`;
  if (plan === "FREE")
    return [
      `${TEMPLATES.filter((t) => !t.premium).length} mẫu thiệp cơ bản`,
      "Xác nhận tham dự & sổ lưu bút",
      "Link mời riêng + mã QR",
      `Trạm phát nhạc: ${p.maxTracks} bài + khách yêu cầu bài hát`,
      photos,
      `Có dòng "Tạo bởi ${SITE_NAME}"`,
    ];
  if (plan === "PREMIUM")
    return [
      `Tất cả ${TEMPLATES.length} mẫu, kể cả màn mở 3D, hoa tươi, đen vàng…`,
      "Hộp quà mừng với mã QR ngân hàng",
      photos,
      `Danh sách phát tới ${p.maxTracks} bài`,
      "Slide chiếu tại tiệc cưới",
      "Không có dòng thương hiệu",
    ];
  return [
    "Mọi quyền lợi của gói Premium",
    photos,
    `Danh sách phát tới ${p.maxTracks} bài`,
    "Hỗ trợ chỉnh thiệp 1-1 theo ý bạn",
    "Ưu tiên trả lời hỗ trợ",
  ];
}
