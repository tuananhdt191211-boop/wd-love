import { TIME_ZONE } from "./site";

/** Giá trị từ <input type="datetime-local"> ("2027-01-15T17:30") hiểu theo giờ Việt Nam (UTC+7, không có giờ mùa hè). */
export function parseVietnamDateTime(value: string) {
  const date = new Date(`${value}:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Ngược lại: Date -> chuỗi cho datetime-local, theo giờ Việt Nam */
export function toVietnamInputValue(date: Date) {
  return new Date(date.getTime() + 7 * 3600_000).toISOString().slice(0, 16);
}

export function formatWeddingDate(date: Date, lang: "vi" | "en" = "vi") {
  if (lang === "en") return new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(date);
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: TIME_ZONE,
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function formatWeddingTime(date: Date) {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
