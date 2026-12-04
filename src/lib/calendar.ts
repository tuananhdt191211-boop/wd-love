const VN_OFFSET_MS = 7 * 3600_000;

/** Ngày/tháng/năm theo giờ Việt Nam */
export function vietnamParts(date: Date) {
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  return { day: vn.getUTCDate(), month: vn.getUTCMonth() + 1, year: vn.getUTCFullYear() };
}

/** Lưới lịch của tháng chứa `date`, tuần bắt đầu từ Thứ Hai. Ô trống = null. */
export function monthGrid(date: Date) {
  const { month, year } = vietnamParts(date);
  const first = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const leading = (first.getUTCDay() + 6) % 7; // CN=0 -> 6
  const cells: (number | null)[] = [...Array(leading).fill(null)];
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  return cells;
}

function gcalTime(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Link "Thêm vào Google Calendar" (mặc định sự kiện kéo dài 3 tiếng) */
export function googleCalendarUrl(opts: { title: string; start: Date; location: string; details?: string }) {
  const end = new Date(opts.start.getTime() + 3 * 3600_000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: opts.title,
    dates: `${gcalTime(opts.start)}/${gcalTime(end)}`,
    location: opts.location,
    details: opts.details ?? "",
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
