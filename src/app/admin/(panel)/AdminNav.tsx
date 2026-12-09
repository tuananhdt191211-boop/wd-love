"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Tổng quan", icon: "📊" },
  { href: "/admin/nguoi-dung", label: "Người dùng", icon: "👤" },
  { href: "/admin/thiep", label: "Thiệp cưới", icon: "💌" },
  { href: "/admin/don-hang", label: "Đơn hàng", icon: "💳" },
  { href: "/admin/kiem-duyet", label: "Kiểm duyệt ảnh", icon: "🛡️" },
  { href: "/admin/blog", label: "Duyệt blog", icon: "📝" },
  { href: "/admin/cong-dong", label: "Cộng đồng", icon: "🖼️" },
  { href: "/admin/dich-vu", label: "Dịch vụ cưới", icon: "🏪" },
  { href: "/admin/nhac", label: "Kho nhạc", icon: "🎵" },
  { href: "/admin/cai-dat", label: "Cài đặt", icon: "⚙️" },
] as const;

export function AdminNav({ moderation, orders, blog, community, vendors }: { moderation: number; orders: number; blog: number; community: number; vendors: number }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:block md:space-y-1 md:pb-6">
      {ITEMS.map((item) => {
        const active = item.href === "/admin" ? path === "/admin" : path.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm transition ${
              active ? "bg-stone-800 font-semibold text-white" : "hover:bg-stone-900 hover:text-white"
            }`}
          >
            <span aria-hidden>{item.icon}</span>
            {item.label}
            {item.href === "/admin/kiem-duyet" && moderation > 0 && (
              <span className="ml-auto rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white">{moderation}</span>
            )}
            {item.href === "/admin/blog" && blog > 0 && (
              <span className="ml-auto rounded-full bg-sky-500 px-1.5 text-xs font-bold text-white">{blog}</span>
            )}
            {item.href === "/admin/cong-dong" && community > 0 && (
              <span className="ml-auto rounded-full bg-rose-500 px-1.5 text-xs font-bold text-white">{community}</span>
            )}
            {item.href === "/admin/dich-vu" && vendors > 0 && (
              <span className="ml-auto rounded-full bg-sky-500 px-1.5 text-xs font-bold text-white">{vendors}</span>
            )}
            {item.href === "/admin/don-hang" && orders > 0 && (
              <span className="ml-auto rounded-full bg-amber-500 px-1.5 text-xs font-bold text-white">{orders}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
