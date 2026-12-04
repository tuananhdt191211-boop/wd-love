import "server-only";
import { randomBytes } from "node:crypto";
import sharp, { type OutputInfo } from "sharp";
import { db } from "./db";
import { photoFileKey } from "./media";
import { PLANS } from "./plans";
import { getCurrentUser } from "./dal";
import { deleteFile, putFile } from "./storage";

export const MAX_PHOTO_BYTES = 20 * 1024 * 1024;
export const MAX_MUSIC_BYTES = 10 * 1024 * 1024;

export class UploadError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

/** Dùng trong Route Handler: kiểm tra đăng nhập + quyền sở hữu đám cưới */
export async function requireOwnedWedding(weddingId: string) {
  // getCurrentUser coi tài khoản bị khóa là chưa đăng nhập
  const user = await getCurrentUser();
  if (!user) throw new UploadError("Vui lòng đăng nhập lại", 401);
  const wedding = await db.wedding.findFirst({
    where: { id: weddingId, ownerId: user.id },
    include: { _count: { select: { photos: true } } },
  });
  if (!wedding) throw new UploadError("Không tìm thấy thiệp", 404);
  return wedding;
}

function newId() {
  return randomBytes(8).toString("hex");
}

/** Nén ảnh (xoay theo EXIF, giới hạn kích thước, WebP) và lưu 2 cỡ: lớn để xem, nhỏ cho lưới/thumbnail */
export async function savePhoto(weddingId: string, file: File) {
  const wedding = await requireOwnedWedding(weddingId);
  const limit = PLANS[wedding.plan].maxPhotos;
  if (wedding._count.photos >= limit) {
    throw new UploadError(
      wedding.plan === "FREE"
        ? `Gói Miễn phí tối đa ${limit} ảnh. Nâng cấp Premium để tải tới ${PLANS.PREMIUM.maxPhotos} ảnh.`
        : `Đã đạt giới hạn ${limit} ảnh.`,
    );
  }
  if (!file.type.startsWith("image/")) throw new UploadError("File không phải ảnh");
  if (file.size > MAX_PHOTO_BYTES) throw new UploadError("Ảnh quá lớn (tối đa 20MB)");

  const input = Buffer.from(await file.arrayBuffer());
  let lg: { data: Buffer; info: OutputInfo };
  let sm: Buffer;
  try {
    const base = sharp(input, { failOn: "error" }).rotate();
    lg = await base
      .clone()
      .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    sm = await base
      .clone()
      .resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 75 })
      .toBuffer();
  } catch {
    throw new UploadError("Không đọc được ảnh. Hãy thử ảnh JPG hoặc PNG khác.");
  }

  const storageKey = `${wedding.id}/${newId()}`;
  await putFile(photoFileKey(storageKey, "lg"), lg.data);
  await putFile(photoFileKey(storageKey, "sm"), sm);

  const last = await db.photo.findFirst({
    where: { weddingId: wedding.id },
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  });
  await db.photo.create({
    data: {
      weddingId: wedding.id,
      storageKey,
      width: lg.info.width,
      height: lg.info.height,
      sizeBytes: lg.data.length + sm.length,
      sortOrder: (last?.sortOrder ?? 0) + 1,
    },
  });
  return wedding;
}

export async function deletePhotoFiles(storageKey: string) {
  await Promise.all([deleteFile(photoFileKey(storageKey, "lg")), deleteFile(photoFileKey(storageKey, "sm"))]);
}

const MUSIC_TYPES: Record<string, "mp3" | "m4a"> = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "m4a",
};

/** Lưu nhạc nền mới, xóa file cũ */
export async function saveMusic(weddingId: string, file: File) {
  const wedding = await requireOwnedWedding(weddingId);
  const ext = MUSIC_TYPES[file.type] ?? (/\.mp3$/i.test(file.name) ? "mp3" : /\.m4a$/i.test(file.name) ? "m4a" : null);
  if (!ext) throw new UploadError("Chỉ nhận file nhạc MP3 hoặc M4A");
  if (file.size > MAX_MUSIC_BYTES) throw new UploadError("File nhạc quá lớn (tối đa 10MB)");

  const key = `${wedding.id}/music-${newId()}.${ext}`;
  await putFile(key, Buffer.from(await file.arrayBuffer()));
  await db.wedding.update({ where: { id: wedding.id }, data: { musicKey: key } });
  if (wedding.musicKey) await deleteFile(wedding.musicKey);
  return wedding;
}
