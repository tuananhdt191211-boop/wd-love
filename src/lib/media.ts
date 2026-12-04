/** Quy ước tên file & URL của ảnh/nhạc. Dùng được ở cả server lẫn client. */

export type PhotoSize = "lg" | "sm";

/** Photo.storageKey = "{weddingId}/{photoId}" -> file thật: "{weddingId}/{photoId}-lg.webp" */
export function photoFileKey(storageKey: string, size: PhotoSize) {
  return `${storageKey}-${size}.webp`;
}

/**
 * URL ảnh. Key bắt đầu bằng "/" là ảnh tĩnh trong public/ (ảnh minh họa của trang xem trước mẫu,
 * VD "/mau/red" -> /mau/red-lg.webp); key trong DB không bao giờ bắt đầu bằng "/".
 */
export function photoUrl(storageKey: string, size: PhotoSize) {
  if (storageKey.startsWith("/")) return photoFileKey(storageKey, size);
  return `/media/${photoFileKey(storageKey, size)}`;
}

export function mediaUrl(fileKey: string) {
  return `/media/${fileKey}`;
}

export type InvitationPhoto = { id: string; storageKey: string; width: number; height: number };
