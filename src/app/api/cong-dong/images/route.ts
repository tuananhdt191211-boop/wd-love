import { msgIn } from "@/lib/site-messages";
import { getSiteLang } from "@/lib/site-lang-server";
import { randomBytes } from "node:crypto";
import exifr from "exifr";
import sharp from "sharp";
import { COMMUNITY_LIMITS, type FeedExif } from "@/lib/community";
import { getCurrentUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { hit } from "@/lib/rate-limit";
import { deleteFile, putFile } from "@/lib/storage";

/**
 * Tải MỘT ảnh cho bài cộng đồng (cần đăng nhập). Ảnh được xoay đúng chiều, bỏ EXIF (vị trí GPS…) và lưu hai cỡ
 * WebP: -lg (2048px, đủ nét cho tác phẩm) và -sm (720px) dưới feed/{userId}/…, phát công khai qua /media.
 * Chỉ giữ thông số chụp (máy, ống kính, khẩu, tốc, ISO) để hiện dưới tác phẩm.
 * Tạo một FeedImage chưa gắn bài (postId = null); createFeedPost gắn nó vào bài lúc đăng.
 */
export async function POST(req: Request) {
  const lang = await getSiteLang();
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: msgIn(lang, "Đăng nhập để tải ảnh") }, { status: 401 });
  if (!hit(`feed-image:${user.id}`, 80, 60 * 60_000)) {
    return Response.json({ error: msgIn(lang, "Bạn tải ảnh nhanh quá, thử lại sau ít phút") }, { status: 429 });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: msgIn(lang, "Thiếu file ảnh") }, { status: 400 });
  if (!file.type.startsWith("image/")) return Response.json({ error: msgIn(lang, "Chỉ nhận file ảnh") }, { status: 400 });
  if (file.size > COMMUNITY_LIMITS.imageBytes) {
    return Response.json({ error: msgIn(lang, `Ảnh tối đa ${COMMUNITY_LIMITS.imageBytes / 1024 / 1024}MB`) }, { status: 413 });
  }

  const raw = Buffer.from(await file.arrayBuffer());
  let lg: Buffer, sm: Buffer, width: number, height: number;
  try {
    const base = sharp(raw, { failOn: "error" }).rotate();
    const [l, s] = await Promise.all([
      base.clone().resize({ width: 2048, height: 2048, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true }),
      base.clone().resize({ width: 720, height: 720, fit: "inside", withoutEnlargement: true }).webp({ quality: 76 }).toBuffer(),
    ]);
    lg = l.data;
    sm = s;
    width = l.info.width;
    height = l.info.height;
  } catch {
    return Response.json({ error: msgIn(lang, "Không đọc được ảnh. Hãy thử ảnh JPG hoặc PNG khác.") }, { status: 400 });
  }

  const exif: FeedExif = {};
  try {
    const p = await exifr.parse(raw, ["Make", "Model", "LensModel", "FocalLength", "FNumber", "ExposureTime", "ISO"]);
    if (p) {
      const camera = [p.Make, p.Model].filter(Boolean).join(" ").trim();
      if (camera) exif.camera = camera.slice(0, 60);
      if (p.LensModel) exif.lens = String(p.LensModel).slice(0, 80);
      if (p.FocalLength) exif.focalLength = `${Math.round(p.FocalLength)}mm`;
      if (p.FNumber) exif.fNumber = `f/${p.FNumber}`;
      if (p.ExposureTime > 0) exif.shutter = p.ExposureTime >= 1 ? `${p.ExposureTime}s` : `1/${Math.round(1 / p.ExposureTime)}s`;
      if (p.ISO) exif.iso = `ISO ${p.ISO}`;
    }
  } catch {
    // Tranh vẽ, ảnh chụp màn hình, PNG: không có EXIF
  }
  // Ảnh lớn được trình duyệt thu nhỏ trước khi gửi (giới hạn ~4,5MB mỗi request) nên mất EXIF:
  // khi đó dùng thông số trình duyệt đọc từ file gốc, chỉ nhận các khóa đã biết, chuỗi ngắn
  if (!Object.keys(exif).length) Object.assign(exif, clientExif(form?.get("exif")));

  const key = `feed/${user.id.toLowerCase()}/${randomBytes(8).toString("hex")}-lg.webp`;
  try {
    await Promise.all([putFile(key, lg), putFile(key.replace(/-lg\.webp$/, "-sm.webp"), sm)]);
  } catch (err) {
    console.error(err);
    return Response.json({ error: msgIn(lang, "Không lưu được ảnh, vui lòng thử lại") }, { status: 500 });
  }
  const image = await db.feedImage.create({
    data: { ownerId: user.id, key, width, height, ...(Object.keys(exif).length && { exif }) },
    select: { id: true, key: true, width: true, height: true },
  });

  // Dọn ảnh tải lên mà không đăng (bỏ dở bài) sau một ngày
  void cleanupOrphans(user.id);

  return Response.json(image);
}

async function cleanupOrphans(userId: string) {
  try {
    const old = await db.feedImage.findMany({
      where: { ownerId: userId, postId: null, createdAt: { lt: new Date(Date.now() - 86_400_000) } },
      select: { id: true, key: true },
      take: 50,
    });
    if (!old.length) return;
    await db.feedImage.deleteMany({ where: { id: { in: old.map((i) => i.id) }, postId: null } });
    await Promise.all(old.flatMap((i) => [deleteFile(i.key), deleteFile(i.key.replace(/-lg\.webp$/, "-sm.webp"))])).catch(() => {});
  } catch (err) {
    console.error("feed orphan cleanup:", err);
  }
}

const EXIF_KEYS = ["camera", "lens", "focalLength", "fNumber", "shutter", "iso"] as const;

function clientExif(v: FormDataEntryValue | null | undefined): FeedExif {
  if (typeof v !== "string" || v.length > 2000) return {};
  try {
    const o = JSON.parse(v) as Record<string, unknown>;
    return Object.fromEntries(
      EXIF_KEYS.flatMap((k) => (typeof o[k] === "string" && o[k] ? [[k, (o[k] as string).replace(/[\u0000-\u001f]/g, "").slice(0, 80)]] : [])),
    );
  } catch {
    return {};
  }
}
