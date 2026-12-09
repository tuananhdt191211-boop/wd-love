"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { logout } from "@/app/actions/auth";
import { UserAvatar } from "@/components/UserAvatar";
import { InstallApp } from "@/components/pwa/InstallApp";

import { menuGroups as groups, type MenuItem as Item, type MenuUser } from "./menu-items";

export type { MenuUser };

/**
 * Menu tài khoản kiểu Facebook: bấm ảnh đại diện mở bảng chức năng cá nhân.
 * Đóng khi bấm ra ngoài, nhấn Esc hoặc chuyển trang.
 */
export function AccountMenu({ user }: { user: MenuUser }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const [seenPath, setSeenPath] = useState(path);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();

  // Chuyển trang thì đóng menu
  if (seenPath !== path) {
    setSeenPath(path);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const all = groups(user);
  const isActive = (it: Item) => (it.match ? it.match(path) : path === it.href || path.startsWith(`${it.href}/`));
  const inMenu = all.some((g) => g.items.some(isActive)) || path.startsWith("/quan-ly/tai-khoan");

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        aria-label="Menu tài khoản"
        className={`group flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 transition hover:bg-stone-900/5 ${open ? "bg-stone-900/5" : ""}`}
      >
        <UserAvatar url={user.avatarUrl} name={user.name} size={36} className={`shadow-sm ring-2 ${inMenu || open ? "ring-rose-400" : "ring-white"}`} />
        <svg viewBox="0 0 20 20" className={`h-4 w-4 text-stone-500 transition ${open ? "rotate-180" : ""}`} aria-hidden>
          <path d="M5 7.5 10 12.5 15 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          id={id}
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(22rem,calc(100vw-1.5rem))] origin-top-right overflow-hidden rounded-2xl bg-white text-left shadow-2xl shadow-stone-900/15 ring-1 ring-stone-200/80 [animation:am-in_.18s_ease-out]"
        >
          <div className="max-h-[calc(100vh-6rem)] overflow-y-auto p-2">
            {/* Thẻ hồ sơ như Facebook: bấm để vào trang tài khoản */}
            <Link href="/quan-ly/tai-khoan" className="flex items-center gap-3 rounded-xl p-3 shadow-sm ring-1 ring-stone-100 transition hover:bg-stone-50">
              <UserAvatar url={user.avatarUrl} name={user.name} size={48} />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate font-semibold text-stone-900">{user.name}</span>
                <span className="block truncate text-xs text-stone-500">{user.email}</span>
                <span className="mt-1 block text-xs font-semibold text-rose-600">Tài khoản & ảnh đại diện</span>
              </span>
            </Link>

            {user.isAdmin && (
              <Link href="/admin" className="mt-2 flex items-center gap-3 rounded-xl bg-gradient-to-r from-rose-50 to-orange-50 px-3 py-2.5 text-sm font-semibold text-rose-700 transition hover:from-rose-100 hover:to-orange-100">
                <Icon>🛡️</Icon> Trang quản trị
              </Link>
            )}

            {all.map((g) => (
              <div key={g.title} className="mt-2 border-t border-stone-100 pt-2">
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-stone-400">{g.title}</p>
                {g.items.map((it) => {
                  const active = isActive(it);
                  return (
                    <Link
                      key={it.href}
                      href={it.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2 transition ${active ? "bg-rose-50 text-rose-700" : "text-stone-800 hover:bg-stone-100"}`}
                    >
                      <Icon active={active}>{it.icon}</Icon>
                      <span className="min-w-0 leading-tight">
                        <span className="block text-sm font-semibold">{it.label}</span>
                        {it.note && <span className="block truncate text-xs text-stone-500">{it.note}</span>}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ))}

            <div className="mt-2 border-t border-stone-100 pt-2">
              <InstallApp
                render={(install, label) => (
                  <button
                    type="button"
                    onClick={install}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-stone-100"
                  >
                    <Icon>📲</Icon>
                    <span className="leading-tight">
                      <span className="block text-sm font-semibold text-stone-800">{label}</span>
                      <span className="block text-xs text-stone-500">Miễn phí, mở nhanh từ màn hình chính</span>
                    </span>
                  </button>
                )}
              />
              <form action={logout}>
                <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-semibold text-stone-800 transition hover:bg-stone-100">
                  <Icon>↩</Icon> Đăng xuất
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Icon({ children, active = false }: { children: ReactNode; active?: boolean }) {
  return (
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base ${active ? "bg-white shadow-sm" : "bg-stone-100"}`} aria-hidden>
      {children}
    </span>
  );
}
