import { userAvatarUrl } from "./avatar";
import { type IconName } from "@/components/MenuIcon";
export const STUDIO_FEED_TAG = "studio:feed";
export const studioProfileTag = (username: string) => `studio:profile:${username}`;
export const studioAlbumTag = (albumId: string) => `studio:album:${albumId}`;

export type StudioRole = "PHOTOGRAPHER" | "ARTIST" | "CLIENT";

/**
 * Thẻ của hồ sơ, chia theo vai trò: chuyên môn của nhiếp ảnh gia / họa sĩ, nhu cầu của khách hàng.
 * Form chỉ hiện thẻ của vai trò đang chọn và server bỏ thẻ không thuộc vai trò. Không đổi `value` đã có
 * (lưu trong CreatorProfile.specialties và dùng trong ?chuyen-mon=).
 */
export const SPECIALTIES_BY_ROLE = {
  PHOTOGRAPHER: [
    { value: "anh-cuoi", label: "Ảnh cưới" },
    { value: "pre-wedding", label: "Pre-wedding" },
    { value: "phong-su-cuoi", label: "Phóng sự cưới" },
    { value: "quay-phim", label: "Quay phim cưới" },
    { value: "chan-dung", label: "Chân dung" },
    { value: "gia-dinh", label: "Gia đình & em bé" },
    { value: "ky-yeu", label: "Kỷ yếu" },
    { value: "thoi-trang", label: "Thời trang" },
    { value: "su-kien", label: "Sự kiện" },
    { value: "san-pham", label: "Sản phẩm" },
    { value: "phong-canh", label: "Phong cảnh" },
  ],
  ARTIST: [
    { value: "ve-chan-dung", label: "Vẽ chân dung" },
    { value: "ky-hoa-tiec-cuoi", label: "Ký họa tại tiệc cưới" },
    { value: "son-dau", label: "Tranh sơn dầu" },
    { value: "mau-nuoc", label: "Màu nước" },
    { value: "digital-art", label: "Digital Art" },
    { value: "minh-hoa", label: "Minh họa" },
    { value: "thiet-ke-thiep", label: "Thiết kế thiệp" },
    { value: "thu-phap", label: "Thư pháp" },
    { value: "tranh-tuong", label: "Tranh tường" },
    { value: "chibi", label: "Chibi / hoạt hình" },
  ],
  CLIENT: [
    { value: "tim-chup-cuoi", label: "Tìm thợ chụp cưới" },
    { value: "tim-pre-wedding", label: "Tìm chụp pre-wedding" },
    { value: "tim-quay-phim", label: "Tìm quay phim cưới" },
    { value: "tim-chup-gia-dinh", label: "Chụp gia đình / em bé" },
    { value: "tim-ve-chan-dung", label: "Đặt vẽ chân dung" },
    { value: "tim-ky-hoa", label: "Mời ký họa tại tiệc" },
    { value: "tim-thiet-ke-thiep", label: "Thiết kế thiệp riêng" },
    { value: "tim-tranh-qua-tang", label: "Tranh làm quà tặng" },
  ],
} as const satisfies Record<StudioRole, readonly { value: string; label: string }[]>;

/** Mọi thẻ (để tra nhãn) */
export const STUDIO_SPECIALTIES = [...SPECIALTIES_BY_ROLE.PHOTOGRAPHER, ...SPECIALTIES_BY_ROLE.ARTIST, ...SPECIALTIES_BY_ROLE.CLIENT];
/** Thẻ của người sáng tác (bộ lọc tác phẩm ở Khám phá) */
export const CREATOR_SPECIALTIES = [...SPECIALTIES_BY_ROLE.PHOTOGRAPHER, ...SPECIALTIES_BY_ROLE.ARTIST];

export const specialtyLabel = (v: string) => STUDIO_SPECIALTIES.find((s) => s.value === v)?.label ?? v;
export const isCreatorRole = (role: StudioRole) => role !== "CLIENT";

export const STUDIO_LIMITS = {
  MAX_STORAGE_BYTES: BigInt(2 * 1024 * 1024 * 1024), // 2GB mặc định mỗi Studio
  MAX_FILE_BYTES: 25 * 1024 * 1024, // 25MB mỗi ảnh
};

export type StudioVariant = "thumb" | "preview" | "original";

/** Ảnh Studio chỉ phát qua route có kiểm tra quyền, không bao giờ qua /media */
export const studioMediaUrl = (id: string, variant: StudioVariant = "thumb") => `/api/studio/media/${id}?variant=${variant}`;

export const ROLE_LABEL = { PHOTOGRAPHER: "Nhiếp ảnh gia", ARTIST: "Họa sĩ", CLIENT: "Khách hàng" } as const;
export const ROLE_LABEL_EN = { PHOTOGRAPHER: "Photographer", ARTIST: "Artist", CLIENT: "Client" } as const;
export const ROLE_ICON: Record<"PHOTOGRAPHER" | "ARTIST" | "CLIENT", IconName> = { PHOTOGRAPHER: "camera", ARTIST: "palette", CLIENT: "handshake" };
/** Nhãn vai trò dạng chip: màu riêng mỗi vai trò */
export const ROLE_CHIP = { PHOTOGRAPHER: "bg-sky-100 text-sky-700", ARTIST: "bg-violet-100 text-violet-700", CLIENT: "bg-amber-100 text-amber-800" } as const;

/** Nhãn hiển thị thông số EXIF (ảnh chụp) và thông số tranh, theo thứ tự hiện trong Lightbox */
export const META_LABELS: [key: string, label: string][] = [
  ["camera", "Máy ảnh"],
  ["lens", "Ống kính"],
  ["focalLength", "Tiêu cự"],
  ["fNumber", "Khẩu độ"],
  ["shutter", "Tốc độ"],
  ["iso", "ISO"],
  ["medium", "Chất liệu"],
  ["dimensions", "Kích thước"],
  ["year", "Năm"],
  ["status", "Tình trạng"],
];

export function formatBytes(bytes: number | bigint) {
  const n = Number(bytes);
  if (n < 1024 * 1024) return `${Math.max(0, Math.round(n / 1024))} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export const PROFILE_IMAGE_KINDS = ["avatar", "cover", "watermark"] as const;
export type ProfileImageKind = (typeof PROFILE_IMAGE_KINDS)[number];

/** Ảnh hồ sơ (avatar/cover/watermark) phát qua route riêng; ?v= đổi theo file nên cache được lâu */
export function studioProfileImageUrl(profileId: string, kind: ProfileImageKind, key: string | null | undefined) {
  if (!key) return null;
  const v = key.split("/").pop()?.replace(/\.[a-z]+$/, "").slice(-12) ?? "";
  return `/api/studio/profile/${profileId}/${kind}?v=${v}`;
}

/**
 * Ảnh đại diện người bình luận: avatar Studio công khai nếu có, không thì ảnh đại diện tài khoản;
 * null thì giao diện hiện chữ cái đầu.
 */
export const commenterAvatar = (u: {
  avatarKey?: string | null;
  creatorProfile?: { id: string; avatarKey: string | null; isPublic: boolean } | null;
} | null | undefined) => {
  const p = u?.creatorProfile;
  return (p?.isPublic ? studioProfileImageUrl(p.id, "avatar", p.avatarKey) : null) ?? userAvatarUrl(u?.avatarKey);
};
/** select Prisma (trên User) đi kèm commenterAvatar */
export const COMMENTER_SELECT = { name: true, avatarKey: true, creatorProfile: { select: { id: true, avatarKey: true, isPublic: true } } } as const;
