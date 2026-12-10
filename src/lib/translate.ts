/**
 * Nút "Dịch" bằng Trợ lý AI (dùng chung server và client).
 * Người đọc dịch bài blog, bài Cộng đồng, giới thiệu Studio sang tiếng Anh (bài tiếng Việt) hoặc tiếng Việt (bài tiếng nước ngoài);
 * chủ thiệp dịch lời mời, câu chuyện, tên lễ, dress code sang các ô tiếng Anh của thiệp.
 * Server: src/lib/translate-server.ts và /api/ai/dich.
 */

export type TranslateKind = "blog" | "feed" | "studio";
export type TranslateTarget = "vi" | "en";

export const isTranslateKind = (v: unknown): v is TranslateKind => v === "blog" || v === "feed" || v === "studio";
export const isTranslateTarget = (v: unknown): v is TranslateTarget => v === "vi" || v === "en";

export const TRANSLATE_LIMITS = {
  /** Lượt dịch mới (chưa có bản lưu) mỗi IP trong 10 phút; bản đã lưu không tính */
  perIp: 15,
  /** Lượt dịch ô tiếng Anh của thiệp mỗi người mỗi ngày */
  formPerDay: 30,
  /** Ký tự tối đa gửi AI cho một trường */
  field: 14_000,
};

/** Chữ chỉ tiếng Việt mới có (bỏ à á é ô… vì tiếng Pháp, Bồ Đào Nha cũng dùng) */
const VI_CHARS = /[ăđơưảãạằắẳẵặầấẩẫậẻẽẹềếểễệỉĩịỏọồốổỗộờớởỡợủũụừứửữựỳỷỹỵ]/gi;

/** Chữ này nên dịch sang đâu: có nhiều dấu tiếng Việt thì sang tiếng Anh, không thì sang tiếng Việt */
export function translateTarget(text: string): TranslateTarget {
  const letters = text.replace(/[^\p{L}]/gu, "").length;
  if (!letters) return "en";
  const vi = text.match(VI_CHARS)?.length ?? 0;
  return vi / letters > 0.01 ? "en" : "vi";
}

/** Nhãn nút theo ngôn ngữ đích: người cần bản tiếng Anh thường không đọc được tiếng Việt, nên nhãn viết bằng tiếng Anh */
export const TRANSLATE_COPY: Record<TranslateTarget, { button: string; loading: string; original: string; note: string }> = {
  en: { button: "Translate to English", loading: "Translating…", original: "Show original (Tiếng Việt)", note: "Translated by AI" },
  vi: { button: "Dịch sang tiếng Việt", loading: "Đang dịch…", original: "Xem bản gốc", note: "Bản dịch bằng AI" },
};

/** Các cặp ô (tiếng Việt → tiếng Anh) trên form thiệp */
export const WEDDING_EN_PAIRS = [
  ["message", "messageEn"],
  ["coupleStory", "coupleStoryEn"],
  ["dressCode", "dressCodeEn"],
  ["eventTitle", "eventTitleEn"],
] as const;
export type WeddingEnSource = (typeof WEDDING_EN_PAIRS)[number][0];
