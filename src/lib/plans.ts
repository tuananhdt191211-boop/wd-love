import type { Plan, Role } from "@/generated/prisma/enums";

export type PlanLimits = {
  label: string;
  /** Giá VND cho mỗi đám cưới */
  price: number;
  premiumTemplates: boolean;
  maxPhotos: number;
  /** Số bài tối đa trong danh sách phát (Trạm phát nhạc); cũng là số bài được tự tải lên */
  maxTracks: number;
  slideshow: boolean;
  /** Hộp quà mừng: hiện mã QR chuyển khoản mừng cưới trên thiệp */
  giftBox: boolean;
  /** Hiện dòng "Tạo bởi ..." ở cuối thiệp */
  branding: boolean;
};

/** Nguồn sự thật duy nhất cho quyền lợi từng gói. Kiểm tra quyền ở server luôn dựa vào đây. */
export const PLANS: Record<Plan, PlanLimits> = {
  FREE: {
    label: "Miễn phí",
    price: 0,
    premiumTemplates: false,
    maxPhotos: 10,
    maxTracks: 1,
    slideshow: false,
    giftBox: false,
    branding: true,
  },
  PREMIUM: {
    label: "Premium",
    price: 89_000,
    premiumTemplates: true,
    maxPhotos: 500,
    maxTracks: 15,
    slideshow: true,
    giftBox: true,
    branding: false,
  },
};

/**
 * Gói của đám cưới mới tạo: người dùng thường bắt đầu ở FREE, admin luôn được PREMIUM
 * (không tạo Order nên không tính vào doanh thu).
 */
export function initialPlan(role: Role): Plan {
  return role === "ADMIN" ? "PREMIUM" : "FREE";
}

export function formatVnd(amount: number) {
  return amount.toLocaleString("vi-VN") + "đ";
}
