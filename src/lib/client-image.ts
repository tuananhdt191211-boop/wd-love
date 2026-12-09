/**
 * Chuẩn bị ảnh trong trình duyệt trước khi tải lên (chỉ dùng ở client component).
 * Vercel chặn request lớn hơn ~4,5MB và ảnh điện thoại thường 5–15MB, nên ảnh lớn được thu nhỏ
 * (cạnh dài tối đa `maxEdge`, JPEG, xoay theo EXIF) trước khi gửi. Ảnh nhỏ gửi nguyên bản.
 */
export const SEND_LIMIT = 4 * 1024 * 1024;

const isHeic = (f: File) => /image\/hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name);

export async function shrinkImage(file: File, maxEdge = 2400): Promise<Blob> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(
      isHeic(file)
        ? "Trình duyệt này không đọc được ảnh HEIC. Hãy mở bằng Safari, hoặc chuyển ảnh sang JPG rồi thử lại."
        : "Không đọc được ảnh này, hãy thử ảnh JPG hoặc PNG khác.",
    );
  }
  const scale = Math.min(1, maxEdge / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  for (const q of [0.9, 0.82, 0.72]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
    if (blob && blob.size <= SEND_LIMIT) return blob;
  }
  throw new Error("Ảnh quá lớn, hãy thử ảnh nhỏ hơn");
}

/** File gửi đi: nguyên bản nếu đủ nhỏ và máy chủ đọc được, ngược lại bản đã thu nhỏ */
export async function prepareImage(file: File, maxEdge = 2400): Promise<{ blob: Blob; name: string }> {
  // HEIC: máy chủ (sharp) không giải mã được, luôn đổi sang JPEG ngay trên máy (Safari làm được)
  if (file.size <= SEND_LIMIT && !isHeic(file)) return { blob: file, name: file.name };
  return { blob: await shrinkImage(file, maxEdge), name: file.name.replace(/\.[^.]+$/, "") + ".jpg" };
}

/** Thông báo dễ hiểu khi máy chủ/nền tảng trả lỗi không phải JSON của app */
export function uploadErrorText(status: number, fallback = "Tải lên thất bại, thử lại nhé") {
  if (status === 413) return "Ảnh quá lớn để gửi, hãy thử ảnh nhỏ hơn";
  if (status === 401) return "Phiên đăng nhập đã hết, hãy đăng nhập lại";
  if (status === 504 || status === 502 || status === 503) return "Máy chủ đang bận, thử lại sau ít phút";
  return fallback;
}
