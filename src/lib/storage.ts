import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Kho lưu file (ảnh cưới, nhạc nền, ảnh Creator Studio). Hiện lưu trên ổ đĩa server tại STORAGE_DIR.
 * Muốn chuyển sang Cloudflare R2/S3: chỉ cần viết lại các hàm dưới đây, phần còn lại không đổi.
 *
 * Khóa (key) thiệp cưới: "{weddingId}/{tên-file}.(webp|mp3|m4a)"
 * Khóa (key) Studio:     "studio/{profileId}/{albumId?}/{tên-file}.(webp|jpg|jpeg|png|avif)"
 * File Studio không bao giờ phát qua /media (luôn 403), chỉ qua /api/studio/** có kiểm tra quyền.
 */
const ROOT = path.resolve(/* turbopackIgnore: true */ process.env.STORAGE_DIR ?? "storage");
const WEDDING_KEY_RE = /^[a-z0-9]+\/[a-z0-9-]+\.(webp|mp3|m4a)$/;
const STUDIO_KEY_RE = /^studio\/[a-z0-9]+(?:\/[a-z0-9]+)?\/[a-z0-9-]+\.(webp|jpg|jpeg|png|avif)$/;

export function isValidKey(key: string) {
  return WEDDING_KEY_RE.test(key) || STUDIO_KEY_RE.test(key);
}

function fullPath(key: string) {
  if (!isValidKey(key)) throw new Error(`Khóa file không hợp lệ: ${key}`);
  return path.join(/* turbopackIgnore: true */ ROOT, key);
}

export async function putFile(key: string, data: Buffer) {
  const file = fullPath(key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
}

export async function getFile(key: string): Promise<Buffer | null> {
  try {
    return await readFile(fullPath(key));
  } catch {
    return null;
  }
}

export async function deleteFile(key: string) {
  await rm(fullPath(key), { force: true });
}

/** Xóa toàn bộ file của một đám cưới (khi xóa thiệp) */
export async function deleteFolder(weddingId: string) {
  if (!/^[a-z0-9]+$/.test(weddingId)) throw new Error("weddingId không hợp lệ");
  await rm(path.join(/* turbopackIgnore: true */ ROOT, weddingId), { recursive: true, force: true });
}

/** Xóa toàn bộ file của một album Studio (hoặc toàn bộ Studio nếu bỏ trống albumId) */
export async function deleteStudioFolder(profileId: string, albumId?: string) {
  if (!/^[a-z0-9]+$/.test(profileId)) throw new Error("profileId không hợp lệ");
  if (albumId && !/^[a-z0-9]+$/.test(albumId)) throw new Error("albumId không hợp lệ");
  const target = albumId
    ? path.join(/* turbopackIgnore: true */ ROOT, "studio", profileId, albumId)
    : path.join(/* turbopackIgnore: true */ ROOT, "studio", profileId);
  await rm(target, { recursive: true, force: true });
}
