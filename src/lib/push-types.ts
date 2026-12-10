/** Các loại thông báo đẩy; người dùng tắt từng loại ở /quan-ly/tai-khoan#thong-bao (User.pushOff) */
export const PUSH_TYPES = [
  { key: "booking", icon: "calendar", label: "Lịch chụp / lịch vẽ", hint: "Khách gửi yêu cầu đặt lịch, nhắc lịch ngày mai và sáng hôm nay" },
  { key: "proof", icon: "checkCircle", label: "Khách chốt ảnh", hint: "Khách gửi danh sách ảnh đã chọn trong album" },
  { key: "contract", icon: "contract", label: "Hợp đồng", hint: "Khách mở xem và ký hợp đồng bạn gửi" },
  { key: "follow", icon: "user", label: "Người theo dõi mới", hint: "Có người bấm theo dõi Studio của bạn" },
  { key: "like", icon: "heart", label: "Lượt thích", hint: "Ảnh, bài Cộng đồng, bài blog của bạn được thích (gộp tối đa 1 lần mỗi giờ cho mỗi bài)" },
  { key: "comment", icon: "comment", label: "Bình luận", hint: "Bình luận mới dưới ảnh, bài của bạn hoặc trả lời bình luận của bạn" },
  { key: "newWork", icon: "image", label: "Tác phẩm mới", hint: "Studio bạn theo dõi đăng ảnh hoặc bài tác phẩm mới" },
] as const;

export type PushType = (typeof PUSH_TYPES)[number]["key"];
export const isPushType = (v: unknown): v is PushType => PUSH_TYPES.some((t) => t.key === v);
