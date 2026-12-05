import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { Backdrop, Logo } from "@/components/site/Brand";
import { requireUser } from "@/lib/dal";
import { DashNav } from "./DashNav";

// Khu quản lý luôn render theo từng người dùng, không có phần tĩnh đáng để prerender
export const instant = false;

export default async function DashboardLayout({ children }: LayoutProps<"/quan-ly">) {
  const user = await requireUser();
  const initial = (user.name?.trim()[0] ?? user.email[0]).toUpperCase();
  return (
    <div className="relative isolate flex flex-1 flex-col bg-[#fdfaf7]">
      <Backdrop fixed />
      <header className="ui-header sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <Logo href="/quan-ly" />
          <DashNav />
          <div className="flex items-center gap-3 text-sm">
            {user.role === "ADMIN" && (
              <Link href="/admin" className="rounded-full bg-[#2a1019] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#3f1a2a]">
                Quản trị
              </Link>
            )}
            <span className="flex items-center gap-2" title={user.email}>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#f6c1cd] to-[#c2566f] text-sm font-bold text-white shadow-sm ring-2 ring-white">
                {initial}
              </span>
              <span className="hidden max-w-32 truncate font-semibold text-stone-700 sm:inline">{user.name}</span>
            </span>
            <form action={logout}>
              <button className="rounded-full px-3 py-1.5 font-semibold text-stone-500 transition hover:bg-white hover:text-stone-900">Đăng xuất</button>
            </form>
          </div>
        </div>
        <span className="ui-progress" aria-hidden />
      </header>
      <main className="ui-page mx-auto w-full max-w-6xl flex-1 px-5 py-10">{children}</main>
    </div>
  );
}
