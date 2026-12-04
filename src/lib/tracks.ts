/** Kiểu dữ liệu bài nhạc dùng được ở cả server lẫn client (Trạm phát nhạc, form chọn nhạc). */

/** Bài trong danh sách phát của thiệp */
export type PlayerTrack = { id: string; title: string; artist: string | null; src: string };

/** Bài trong form chọn nhạc: từ kho chung hoặc nhạc riêng (own) của thiệp */
export type PickerTrack = PlayerTrack & { category: string | null; own: boolean };

export const MUSIC_ACCEPT = "audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a";
export const MAX_MUSIC_MB = 10;

/** "01. Ten-bai_hat (Official).mp3" -> "Ten bai hat (Official)" */
export function titleFromFilename(name: string) {
  const base = name
    .replace(/\.[^.]+$/, "")
    .replace(/^\s*\d{1,3}[\s.\-_]+/, "")
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (base || "Bài nhạc").slice(0, 120);
}
