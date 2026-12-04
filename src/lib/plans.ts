import type { Plan } from "@/generated/prisma/enums";

export type PlanLimits = {
  label: string;
  /** Giá VND cho mỗi đám cưới */
  price: number;
  premiumTemplates: boolean;
  maxPhotos: number;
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
    slideshow: false,
    giftBox: false,
    branding: true,
  },
  PREMIUM: {
    label: "Premium",
    price: 89_000,
    premiumTemplates: true,
    maxPhotos: 500,
    slideshow: true,
    giftBox: true,
    branding: false,
  },
};

export function formatVnd(amount: number) {
  return amount.toLocaleString("vi-VN") + "đ";
}
