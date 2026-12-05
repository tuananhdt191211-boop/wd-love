import type { Plan, Role } from "@/generated/prisma/enums";

export type PlanLimits = {
  label: string;
  /** Giá VND cho mỗi đám cưới (trả một lần) */
  price: number;
  /** Thứ hạng: chỉ nâng được lên gói có hạng cao hơn */
  rank: number;
  premiumTemplates: boolean;
  maxPhotos: number;
  /** Số bài tối đa trong danh sách phát (Trạm phát nhạc); cũng là số bài được tự tải lên */
  maxTracks: number;
  slideshow: boolean;
  /** Hộp quà mừng: hiện mã QR chuyển khoản mừng cưới trên thiệp */
  giftBox: boolean;
  /** Hiện dòng "Tạo bởi ..." ở cuối thiệp */
  branding: boolean;
  /** Hỗ trợ chỉnh thiệp 1-1 và được ưu tiên trả lời (dịch vụ do người, không phải tính năng trong code) */
  concierge: boolean;
};

/** Nguồn sự thật duy nhất cho quyền lợi từng gói. Kiểm tra quyền ở server luôn dựa vào đây. */
export const PLANS: Record<Plan, PlanLimits> = {
  FREE: {
    label: "Miễn phí",
    price: 0,
    rank: 0,
    premiumTemplates: false,
    maxPhotos: 10,
    maxTracks: 1,
    slideshow: false,
    giftBox: false,
    branding: true,
    concierge: false,
  },
  PREMIUM: {
    label: "Premium",
    price: 89_000,
    rank: 1,
    premiumTemplates: true,
    maxPhotos: 500,
    maxTracks: 15,
    slideshow: true,
    giftBox: true,
    branding: false,
    concierge: false,
  },
  VIP: {
    label: "VIP",
    price: 199_000,
    rank: 2,
    premiumTemplates: true,
    maxPhotos: 2000,
    maxTracks: 30,
    slideshow: true,
    giftBox: true,
    branding: false,
    concierge: true,
  },
};

/** Các gói trả phí, thấp tới cao */
export const PAID_PLANS = ["PREMIUM", "VIP"] as const satisfies readonly Plan[];

/** Gói người dùng có thể nâng lên từ gói hiện tại */
export function upgradesFrom(plan: Plan): Plan[] {
  return PAID_PLANS.filter((p) => PLANS[p].rank > PLANS[plan].rank);
}

/** Số tiền phải trả để nâng từ `from` lên `to`: chỉ trả phần chênh lệch */
export function upgradePrice(from: Plan, to: Plan) {
  return Math.max(0, PLANS[to].price - PLANS[from].price);
}

export function isPaid(plan: Plan) {
  return PLANS[plan].rank > 0;
}

/**
 * Gói của đám cưới mới tạo: người dùng thường bắt đầu ở FREE, admin luôn được gói cao nhất
 * (không tạo Order nên không tính vào doanh thu).
 */
export function initialPlan(role: Role): Plan {
  return role === "ADMIN" ? "VIP" : "FREE";
}

export function formatVnd(amount: number) {
  return amount.toLocaleString("vi-VN") + "đ";
}

/** Câu gợi ý nâng cấp khi chạm giới hạn: gói gần nhất có giới hạn cao hơn */
export function nextPlanFor(plan: Plan, key: "maxPhotos" | "maxTracks"): Plan | null {
  return upgradesFrom(plan).find((p) => PLANS[p][key] > PLANS[plan][key]) ?? null;
}

/**
 * Câu báo khi chạm giới hạn ảnh/bài nhạc, kèm gợi ý gói kế tiếp nếu có.
 * VD: "Gói Miễn phí được 10 ảnh. Nâng cấp Premium 89.000đ để có tới 500 ảnh."
 */
export function limitMessage(plan: Plan, key: "maxPhotos" | "maxTracks", what: string) {
  const max = PLANS[plan][key];
  const unit = key === "maxPhotos" ? "ảnh" : "bài";
  const next = nextPlanFor(plan, key);
  return next
    ? `Gói ${PLANS[plan].label} được ${max} ${unit}${what ? ` ${what}` : ""}. Nâng cấp ${PLANS[next].label} ${formatVnd(upgradePrice(plan, next))} để có tới ${PLANS[next][key].toLocaleString("vi-VN")} ${unit}.`
    : `Đã đạt giới hạn ${max.toLocaleString("vi-VN")} ${unit}${what ? ` ${what}` : ""}.`;
}
