import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Kho lưu file (ảnh cưới, nhạc nền). Hiện lưu trên ổ đĩa server tại STORAGE_DIR.
 * Muốn chuyển sang Cloudflare R2/S3: chỉ cần viết lại 3 hàm dưới đây, phần còn lại không đổi.
 *
 * Khóa (key) dạng "{weddingId}/{tên-file}", chỉ gồm chữ thường, số, gạch ngang, dấu chấm.
 */
const ROOT = path.resolve(/* turbopackIgnore: true */ process.env.STORAGE_DIR ?? "storage");
const KEY_RE = /^[a-z0-9]+\/[a-z0-9-]+\.(webp|mp3|m4a)$/;

export function isValidKey(key: string) {
  return KEY_RE.test(key);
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
