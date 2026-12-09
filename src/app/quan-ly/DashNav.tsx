"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/quan-ly", label: "Thiệp của tôi" },
  { href: "/quan-ly/tao-moi", label: "Tạo thiệp" },
  { href: "/mau-thiep", label: "Mẫu thiệp" },
  { href: "/quan-ly/studio", label: "Studio" },
  { href: "/kham-pha", label: "Khám phá" },
  { href: "/khoanh-khac", label: "Khoảnh khắc" },
] as const;

/** Menu khu quản lý; link đang xem có gạch chân (ui-nav trong site.css) */
export function DashNav() {
  const path = usePathname();
  return (
    <nav className="ui-nav hidden items-center gap-6 text-sm font-semibold text-stone-500 md:flex">
      {ITEMS.map((item) => {
        const active = item.href === "/quan-ly" ? path === "/quan-ly" || /^\/quan-ly\/(?!tao-moi|studio)/.test(path) : path.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className="hover:text-stone-900">
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
