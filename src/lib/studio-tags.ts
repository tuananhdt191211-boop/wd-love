export const STUDIO_FEED_TAG = "studio:feed";
export const studioProfileTag = (username: string) => `studio:profile:${username}`;
export const studioAlbumTag = (albumId: string) => `studio:album:${albumId}`;

export const STUDIO_SPECIALTIES = [
  { value: "anh-cuoi", label: "Ảnh cưới" },
  { value: "chan-dung", label: "Chân dung" },
  { value: "phong-canh", label: "Phong cảnh" },
  { value: "su-kien", label: "Sự kiện" },
  { value: "son-dau", label: "Tranh sơn dầu" },
  { value: "mau-nuoc", label: "Màu nước" },
  { value: "digital-art", label: "Digital Art" },
  { value: "minh-hoa", label: "Minh họa" },
] as const;

export const STUDIO_LIMITS = {
  MAX_STORAGE_BYTES: BigInt(2 * 1024 * 1024 * 1024), // 2GB mặc định mỗi Studio
  MAX_FILE_BYTES: 25 * 1024 * 1024, // 25MB mỗi ảnh
};

export type StudioVariant = "thumb" | "preview" | "original";

/** Ảnh Studio chỉ phát qua route có kiểm tra quyền, không bao giờ qua /media */
export const studioMediaUrl = (id: string, variant: StudioVariant = "thumb") => `/api/studio/media/${id}?variant=${variant}`;

export const ROLE_LABEL = { PHOTOGRAPHER: "Nhiếp ảnh gia", ARTIST: "Họa sĩ" } as const;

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
