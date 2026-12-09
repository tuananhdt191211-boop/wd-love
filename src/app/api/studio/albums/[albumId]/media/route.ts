import { NextResponse, after } from "next/server";
import { revalidateTag } from "next/cache";
import { pushNewStudioMedia } from "@/lib/push-events";
import crypto from "node:crypto";
import sharp from "sharp";
import exifr from "exifr";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/dal";
import { getFile, putFile, StorageError } from "@/lib/storage";
import {
  STUDIO_FEED_TAG,
  STUDIO_LIMITS,
  studioAlbumTag,
  studioProfileTag,
} from "@/lib/studio-tags";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

function formatShutter(exposureTime?: number): string | undefined {
  if (!exposureTime || exposureTime <= 0) return undefined;
  if (exposureTime >= 1) return `${exposureTime}s`;
  return `1/${Math.round(1 / exposureTime)}s`;
}

/** Lỗi không lường trước (kho file, sharp…) trả JSON có thông báo, không để 500 rỗng */
export async function POST(request: Request, context: { params: Promise<{ albumId: string }> }) {
  try {
    return await handlePost(request, context);
  } catch (e) {
    console.error("studio media upload:", e);
    return NextResponse.json({ error: e instanceof StorageError ? e.message : `Lỗi máy chủ khi lưu ảnh (${e instanceof Error ? e.name : "Unknown"}), thử lại sau` }, { status: 500 });
  }
}

async function handlePost(
  request: Request,
  context: { params: Promise<{ albumId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { albumId } = await context.params;
  const album = await db.studioAlbum.findFirst({
    where: { id: albumId, profile: { userId: user.id } },
    include: { profile: true },
  });

  if (!album) {
    return NextResponse.json({ error: "Không tìm thấy album" }, { status: 404 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Thiếu tệp ảnh" }, { status: 400 });
  }

  const origExt = ALLOWED_TYPES[file.type];
  if (!origExt) {
    return NextResponse.json({ error: "Chỉ hỗ trợ ảnh JPG, PNG, WebP, AVIF" }, { status: 400 });
  }
  if (file.size > STUDIO_LIMITS.MAX_FILE_BYTES) {
    return NextResponse.json({ error: "Ảnh vượt quá giới hạn 25MB" }, { status: 400 });
  }
  if (album.profile.storageBytes + BigInt(file.size) > STUDIO_LIMITS.MAX_STORAGE_BYTES) {
    return NextResponse.json({ error: "Đã hết dung lượng lưu trữ của Studio" }, { status: 400 });
  }

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const caption = String(formData.get("caption") ?? "").trim().slice(0, 500) || null;
  const keepOriginal = formData.get("keepOriginal") === "true";
  const showOnFeed = formData.get("showOnFeed") !== "false";

  const artworkMedium = String(formData.get("medium") ?? "").trim();
  const artworkDimensions = String(formData.get("dimensions") ?? "").trim();
  const artworkYear = String(formData.get("year") ?? "").trim();
  const artworkStatus = String(formData.get("status") ?? "").trim();

  const exifData: Record<string, string | number> = {};
  try {
    const parsed = await exifr.parse(rawBuffer, [
      "Make",
      "Model",
      "LensModel",
      "FocalLength",
      "FNumber",
      "ExposureTime",
      "ISO",
    ]);
    if (parsed) {
      const camera = [parsed.Make, parsed.Model].filter(Boolean).join(" ").trim();
      if (camera) exifData.camera = camera;
      if (parsed.LensModel) exifData.lens = String(parsed.LensModel);
      if (parsed.FocalLength) exifData.focalLength = `${Math.round(parsed.FocalLength)}mm`;
      if (parsed.FNumber) exifData.fNumber = `f/${parsed.FNumber}`;
      const shutter = formatShutter(parsed.ExposureTime);
      if (shutter) exifData.shutter = shutter;
      if (parsed.ISO) exifData.iso = `ISO ${parsed.ISO}`;
    }
  } catch {
    // Ảnh PNG/tranh vẽ không có EXIF -> bỏ qua
  }

  const metadata = {
    ...exifData,
    ...(artworkMedium ? { medium: artworkMedium } : {}),
    ...(artworkDimensions ? { dimensions: artworkDimensions } : {}),
    ...(artworkYear ? { year: artworkYear } : {}),
    ...(artworkStatus ? { status: artworkStatus } : {}),
  };

  const baseImage = sharp(rawBuffer).rotate();
  const meta = await baseImage.metadata();
  const origWidth = meta.width ?? 1200;
  const origHeight = meta.height ?? 800;

  const thumbBuf = await baseImage
    .clone()
    .resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  let previewPipeline = baseImage
    .clone()
    .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true });

  if (album.watermarkPreview && album.profile.watermarkKey) {
    const wmBuf = await getFile(album.profile.watermarkKey);
    if (wmBuf) {
      const previewInfo = await previewPipeline.clone().toBuffer({ resolveWithObject: true });
      const wmTargetWidth = Math.max(120, Math.round(previewInfo.info.width * 0.22));
      const resizedWm = await sharp(wmBuf)
        .resize({ width: wmTargetWidth, withoutEnlargement: true })
        .png()
        .toBuffer();

      previewPipeline = sharp(previewInfo.data).composite([
        { input: resizedWm, gravity: "southeast", blend: "over" },
      ]);
    }
  }

  const previewResult = await previewPipeline
    .webp({ quality: 88 })
    .toBuffer({ resolveWithObject: true });

  const uid = crypto.randomUUID();
  const prefix = `studio/${album.profileId}/${album.id}/${uid}`;
  const thumbKey = `${prefix}-sm.webp`;
  const previewKey = `${prefix}-lg.webp`;
  let originalKey: string | null = null;
  let storedBytes = thumbBuf.length + previewResult.data.length;

  await putFile(thumbKey, thumbBuf);
  await putFile(previewKey, previewResult.data);

  if (keepOriginal) {
    originalKey = `${prefix}-orig.${origExt}`;
    await putFile(originalKey, rawBuffer);
    storedBytes += rawBuffer.length;
  }

  const media = await db.$transaction(async (tx) => {
    const created = await tx.studioMedia.create({
      data: {
        albumId: album.id,
        thumbKey,
        previewKey,
        originalKey,
        width: previewResult.info.width || origWidth,
        height: previewResult.info.height || origHeight,
        sizeBytes: storedBytes,
        caption,
        fileName: file.name.slice(0, 200) || null,
        showOnFeed,
        metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
      },
    });

    await tx.creatorProfile.update({
      where: { id: album.profileId },
      data: { storageBytes: { increment: BigInt(storedBytes) } },
    });

    return created;
  });

  revalidateTag(studioAlbumTag(album.id), { expire: 0 });
  revalidateTag(studioProfileTag(album.profile.username), { expire: 0 });
  if (album.visibility === "PUBLIC") {
    revalidateTag(STUDIO_FEED_TAG, { expire: 0 });
    // Báo người theo dõi (gộp: mỗi album tối đa 1 lần / 6 giờ)
    after(() => pushNewStudioMedia(media.id));
  }

  return NextResponse.json({ id: media.id, width: media.width, height: media.height });
}