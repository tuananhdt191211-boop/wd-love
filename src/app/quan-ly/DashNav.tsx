"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Menu chính khi đã đăng nhập: "Thiệp của tôi" + các trang công khai của web.
 * Chức năng cá nhân (Studio, blog, dịch vụ, tài khoản…) nằm trong menu ảnh đại diện (AccountMenu).
 */
const ITEMS: { href: string; label: string; match: (p: string) => boolean }[] = [
  { href: "/quan-ly", label: "Thiệp của tôi", match: (p) => p === "/quan-ly" || /^\/quan-ly\/(?!studio|blog|dich-vu|tai-khoan)/.test(p) },
  { href: "/mau-thiep", label: "Mẫu thiệp", match: (p) => p.startsWith("/mau-thiep") },
  { href: "/dich-vu-cuoi", label: "Studio cưới", match: (p) => p.startsWith("/dich-vu-cuoi") },
  { href: "/kham-pha", label: "Khám phá", match: (p) => p.startsWith("/kham-pha") || p.startsWith("/studio/") },
  { href: "/cong-dong", label: "Cộng đồng", match: (p) => p.startsWith("/cong-dong") },
  { href: "/blog", label: "Blog", match: (p) => p.startsWith("/blog") },
  { href: "/khoanh-khac", label: "Khoảnh khắc", match: (p) => p.startsWith("/khoanh-khac") },
];

/** mobile: hàng cuộn ngang dưới header (điện thoại, máy tính bảng); mặc định: trong header (màn rộng) */
export function DashNav({ mobile = false }: { mobile?: boolean }) {
  const path = usePathname();
  return (
    <nav
      aria-label="Menu chính"
      className={
        mobile
          ? "ui-nav flex gap-6 overflow-x-auto border-t border-stone-200/60 px-5 py-2.5 text-[13px] font-semibold text-stone-500 [scrollbar-width:none] lg:hidden"
          : "ui-nav hidden items-center gap-4 text-sm font-semibold text-stone-500 lg:flex xl:gap-6"
      }
    >
      {ITEMS.map((item) => (
        <Link key={item.href} href={item.href} aria-current={item.match(path) ? "page" : undefined} className="shrink-0 whitespace-nowrap hover:text-stone-900">
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
