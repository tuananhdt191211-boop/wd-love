"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/quan-ly", label: "Thiệp của tôi" },
  { href: "/quan-ly/tao-moi", label: "Tạo thiệp" },
  { href: "/mau-thiep", label: "Mẫu thiệp" },
  { href: "/quan-ly/studio", label: "Studio" },
  { href: "/quan-ly/blog", label: "Blog" },
  { href: "/quan-ly/dich-vu", label: "Dịch vụ" },
  { href: "/kham-pha", label: "Khám phá" },
  { href: "/khoanh-khac", label: "Khoảnh khắc" },
] as const;

/** Menu khu quản lý; link đang xem có gạch chân (ui-nav trong site.css) */
/** mobile: hàng cuộn ngang dưới header (điện thoại); mặc định: trong header (máy tính) */
export function DashNav({ mobile = false }: { mobile?: boolean }) {
  const path = usePathname();
  return (
    <nav
      className={
        mobile
          ? "ui-nav flex gap-6 overflow-x-auto border-t border-stone-200/60 px-5 py-2.5 text-[13px] font-semibold text-stone-500 [scrollbar-width:none] md:hidden"
          : "ui-nav hidden items-center gap-5 text-sm font-semibold text-stone-500 md:flex"
      }
    >
      {ITEMS.map((item) => {
        const active = item.href === "/quan-ly" ? path === "/quan-ly" || /^\/quan-ly\/(?!tao-moi|studio|blog|dich-vu|tai-khoan)/.test(path) : path.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className="shrink-0 hover:text-stone-900">
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
