/** Khách chọn ảnh (proofing) trong album Studio: hằng số và định dạng xuất dùng chung cho client và server */

/** Yêu cầu chỉnh nhanh khách bấm trên từng ảnh đã chọn (lưu `key` trong StudioPick.tags) */
export const PICK_TAGS = [
  { key: "da", label: "Làm mịn da" },
  { key: "eo", label: "Chỉnh dáng, thon gọn" },
  { key: "sang", label: "Chỉnh sáng" },
  { key: "xoa-nguoi", label: "Xóa người thừa" },
  { key: "xoa-vat", label: "Xóa vật thừa" },
  { key: "mau-goc", label: "Giữ màu gốc" },
  { key: "den-trang", label: "Đen trắng" },
  { key: "in-lon", label: "In khổ lớn" },
] as const;

export type PickTag = (typeof PICK_TAGS)[number]["key"];
const TAG_LABEL: Record<string, string> = Object.fromEntries(PICK_TAGS.map((t) => [t.key, t.label]));
export const pickTagLabel = (key: string) => TAG_LABEL[key] ?? key;
export const cleanPickTags = (tags: unknown): PickTag[] =>
  Array.isArray(tags) ? PICK_TAGS.filter((t) => tags.includes(t.key)).map((t) => t.key) : [];

export const PICK_LIMIT_MAX = 2000;

/** Tên file bỏ đuôi: "IMG_0123.CR3" -> "IMG_0123", để khớp cả file RAW lẫn JPG cùng tên */
export const baseName = (name: string) => name.replace(/\.[A-Za-z0-9]{2,5}$/, "");

type PickRow = { fileName: string | null; fallback: string; note?: string | null; tags?: string[] };

const nameOf = (p: PickRow) => (p.fileName ? baseName(p.fileName) : p.fallback);

/**
 * Chuỗi dán vào ô lọc theo tên file: Lightroom (Library Filter › Text › Filename › Contains),
 * Capture One, Bridge đều nhận danh sách cách nhau bằng dấu phẩy và tìm ảnh khớp bất kỳ tên nào.
 */
export const lightroomFilter = (rows: PickRow[]) => rows.map(nameOf).join(", ");

/** Mỗi dòng một tên file (dán vào Excel, Zalo, công cụ lọc ảnh) */
export const fileLines = (rows: PickRow[]) => rows.map((p) => p.fileName ?? p.fallback).join("\n");

/** Danh sách cho thợ retouch: tên file + yêu cầu chỉnh + ghi chú */
export const retouchList = (rows: PickRow[]) =>
  rows
    .map((p) => {
      const extra = [...(p.tags ?? []).map(pickTagLabel), p.note?.trim()].filter(Boolean).join("; ");
      return `${p.fileName ?? p.fallback}${extra ? ` - ${extra}` : ""}`;
    })
    .join("\n");
