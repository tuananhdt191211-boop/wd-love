/**
 * Danh sách khách mời: hằng số, đọc danh sách dán vào, dựng link riêng và lời mời.
 * Dùng được ở cả server lẫn client (không truy cập DB).
 */
import { SIDE_PARAM, type Side } from "@/lib/events";

export const GUEST_LIMITS = {
  /** Tổng số khách của một thiệp */
  perWedding: 3000,
  /** Số dòng mỗi lần dán */
  perPaste: 500,
  name: 60,
  group: 40,
  phone: 20,
  note: 200,
} as const;

/** Tham số link riêng: ?k= mã khách (đếm lượt mở, gắn RSVP) */
export const GUEST_TOKEN_PARAM = "k";
export const GUEST_TOKEN_RE = /^[a-z2-9]{8}$/;

const PHONE_RE = /^\+?[\d\s.\-()]{8,20}$/;

export type ParsedGuest = { name: string; group?: string; phone?: string };

/**
 * Mỗi dòng một khách. Cột cách nhau bằng Tab (dán từ Excel / Google Sheets), "|" hoặc ";":
 * Tên | Nhóm | Số điện thoại (thứ tự nhóm và SĐT không quan trọng: cột trông như SĐT là SĐT).
 * Bỏ số thứ tự đầu dòng ("1.", "2)", "- ") và dòng trống.
 */
export function parseGuestText(text: string): ParsedGuest[] {
  const out: ParsedGuest[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const cols = raw
      .split(/\t|\s*\|\s*|\s*;\s*/)
      .map((c) => c.trim())
      .filter(Boolean);
    if (!cols.length) continue;
    const name = cols[0].replace(/^(\d{1,4}[.)]\s*|[-•*]\s+)/, "").trim().slice(0, GUEST_LIMITS.name);
    if (!name || /^(tên|ten|họ tên|name)$/i.test(name)) continue; // dòng tiêu đề của bảng tính
    const g: ParsedGuest = { name };
    for (const c of cols.slice(1)) {
      if (!g.phone && PHONE_RE.test(c)) g.phone = c.replace(/[^\d+]/g, "").slice(0, GUEST_LIMITS.phone);
      else if (!g.group) g.group = c.slice(0, GUEST_LIMITS.group);
    }
    out.push(g);
  }
  return out;
}

/** So khớp tên không phân biệt hoa thường, dấu, khoảng trắng */
export const nameKey = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

export function guestLink(baseUrl: string, g: { name: string; side: string; token: string }) {
  const parts = [`khach=${encodeURIComponent(g.name)}`];
  if (g.side === "groom" || g.side === "bride") parts.push(`ben=${SIDE_PARAM[g.side as Exclude<Side, "both">]}`);
  parts.push(`${GUEST_TOKEN_PARAM}=${g.token}`);
  return `${baseUrl}?${parts.join("&")}`;
}

export const DEFAULT_INVITE_MESSAGE =
  "Trân trọng kính mời {ten} đến chung vui trong ngày cưới của {cap_doi}.\nThiệp mời của bạn: {link}";

/** Lời mời mặc định cho thiệp tiếng Anh (lời gửi khách theo ngôn ngữ thiệp, không theo giao diện) */
export const DEFAULT_INVITE_MESSAGE_EN =
  "Dear {ten}, we would love you to celebrate our wedding with us, {cap_doi}.\nYour invitation: {link}";

export function inviteMessage(template: string, vars: { ten: string; link: string; cap_doi: string; ngay: string }) {
  const t = template.trim() || DEFAULT_INVITE_MESSAGE;
  const filled = t.replace(/\{(ten|link|cap_doi|ngay)\}/g, (_, k: keyof typeof vars) => vars[k]);
  // Quên chèn {link} thì vẫn gửi kèm link
  return t.includes("{link}") ? filled : `${filled}\n${vars.link}`;
}

export type GuestStatus = "new" | "sent" | "opened" | "yes" | "no" | "maybe";

export const STATUS_LABEL: Record<GuestStatus, string> = {
  new: "Chưa gửi",
  sent: "Đã gửi",
  opened: "Đã xem thiệp",
  yes: "Sẽ đến",
  no: "Không đến",
  maybe: "Chưa chắc",
};
export const STATUS_LABEL_EN: Record<GuestStatus, string> = {
  new: "Not sent",
  sent: "Sent",
  opened: "Opened",
  yes: "Coming",
  no: "Not coming",
  maybe: "Not sure",
};
