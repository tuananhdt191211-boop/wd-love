/** Lý do báo cáo ảnh công khai (dùng ở cả nút báo cáo và server action) */
export const REPORT_REASONS = [
  "Nội dung không phù hợp",
  "Ảnh của tôi bị đăng khi chưa cho phép",
  "Spam / quảng cáo",
  "Khác",
] as const;

/** Nhãn tiếng Anh cho người dùng giao diện EN (giá trị gửi lên vẫn là câu tiếng Việt) */
export const REPORT_REASON_EN: Record<(typeof REPORT_REASONS)[number], string> = {
  "Nội dung không phù hợp": "Inappropriate content",
  "Ảnh của tôi bị đăng khi chưa cho phép": "My photo was posted without permission",
  "Spam / quảng cáo": "Spam / advertising",
  "Khác": "Other",
};
