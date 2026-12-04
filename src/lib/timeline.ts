export type TimelineItem = { time: string; title: string };

/**
 * Người dùng nhập mỗi mốc một dòng: "17:00 Đón khách", "17h30 - Làm lễ".
 * Dòng không có giờ ở đầu thì giữ nguyên làm tiêu đề, không có giờ.
 */
export function parseTimeline(text: string): TimelineItem[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 12)
    .map((line) => {
      const m = line.match(/^(\d{1,2})\s*[:hH]\s*(\d{2})?\s*[-–:.]?\s*(.*)$/);
      if (!m) return { time: "", title: line.slice(0, 80) };
      const time = `${m[1].padStart(2, "0")}:${m[2] ?? "00"}`;
      return { time, title: m[3].slice(0, 80) };
    })
    .filter((i) => i.title);
}

/** Đọc an toàn giá trị Json từ DB */
export function readTimeline(value: unknown): TimelineItem[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (i): i is TimelineItem => typeof i?.time === "string" && typeof i?.title === "string",
  );
}

export function timelineToText(value: unknown) {
  return readTimeline(value)
    .map((i) => (i.time ? `${i.time} ${i.title}` : i.title))
    .join("\n");
}
