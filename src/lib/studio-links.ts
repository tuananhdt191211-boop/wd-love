import { both } from "./site-messages";
/**
 * Liên kết cá nhân trên hồ sơ Creator Studio: website / portfolio và mạng xã hội.
 * Người dùng nhập tự do ("@ten", "instagram.com/ten", link đầy đủ); normalizeLink chuẩn hóa thành
 * một URL https hợp lệ của đúng mạng đó, hoặc trả về lỗi. Dùng chung cho server action và trang hiển thị.
 */

export const LINK_KINDS = ["website", "instagram", "facebook", "tiktok"] as const;
export type LinkKind = (typeof LINK_KINDS)[number];

export const LINK_META: Record<LinkKind, { label: string; field: string; placeholder: string; placeholderEn: string; hosts: string[] | null; profile: (handle: string) => string }> = {
  website: { label: "Website / Portfolio", field: "websiteUrl", placeholder: "tenban.com hoặc link Behance, Flickr…", placeholderEn: "yourname.com or a Behance, Flickr link…", hosts: null, profile: (h) => `https://${h}` },
  instagram: { label: "Instagram", field: "instagramUrl", placeholder: "@tenban hoặc instagram.com/tenban", placeholderEn: "@yourname or instagram.com/yourname", hosts: ["instagram.com"], profile: (h) => `https://www.instagram.com/${h}` },
  facebook: { label: "Facebook", field: "facebookUrl", placeholder: "facebook.com/tenban", placeholderEn: "facebook.com/yourname", hosts: ["facebook.com", "fb.com", "fb.me"], profile: (h) => `https://www.facebook.com/${h}` },
  tiktok: { label: "TikTok", field: "tiktokUrl", placeholder: "@tenban hoặc tiktok.com/@tenban", placeholderEn: "@yourname or tiktok.com/@yourname", hosts: ["tiktok.com"], profile: (h) => `https://www.tiktok.com/@${h}` },
};

const HANDLE = /^@?([A-Za-z0-9._-]{2,60})$/;

function hostOk(host: string, hosts: string[]) {
  const h = host.toLowerCase().replace(/^www\.|^m\.|^web\./, "");
  return hosts.some((x) => h === x || h.endsWith(`.${x}`));
}

/** "" → null (bỏ trống), URL chuẩn → chuỗi, không hợp lệ → { error } */
export function normalizeLink(kind: LinkKind, input: string): string | null | { error: string } {
  const raw = input.trim();
  if (!raw) return null;
  const meta = LINK_META[kind];
  const handle = HANDLE.exec(raw);
  // Chỉ gõ tên tài khoản: "@ten", "ten", hoặc "thu.ha" không có "/" và không phải tên miền của mạng đó
  if (meta.hosts && handle && (raw.startsWith("@") || !raw.includes(".") || !hostOk(raw, meta.hosts))) return meta.profile(handle[1]);
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return { error: "Link không hợp lệ" };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { error: "Link không hợp lệ" };
  if (!url.hostname.includes(".") || url.username || url.password) return { error: "Link không hợp lệ" };
  if (meta.hosts && !hostOk(url.hostname, meta.hosts)) return { error: both(`Nhập link ${meta.label} (${meta.hosts[0]}/…)`, `Enter a ${meta.label} link (${meta.hosts[0]}/…)`) };
  url.protocol = "https:";
  url.hash = "";
  const out = url.toString().replace(/\/$/, "");
  return out.length > 200 ? { error: "Link quá dài" } : out;
}

/** Chữ hiện cạnh biểu tượng: "@ten" cho mạng xã hội, tên miền + đường dẫn cho website */
export function linkLabel(kind: LinkKind, href: string) {
  try {
    const u = new URL(href);
    const path = u.pathname.replace(/\/$/, "");
    if (kind === "website") return (u.hostname.replace(/^www\./, "") + path).slice(0, 40);
    const seg = path.split("/").filter(Boolean);
    if (kind === "tiktok") return seg[0] ?? "TikTok";
    if (kind === "facebook" && seg[0] === "profile.php") return "Facebook";
    return seg[0] ? `@${seg[0].replace(/^@/, "")}` : LINK_META[kind].label;
  } catch {
    return LINK_META[kind].label;
  }
}
