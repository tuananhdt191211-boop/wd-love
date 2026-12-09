import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { Backdrop, Logo } from "@/components/site/Brand";
import { UserAvatar } from "@/components/UserAvatar";
import { userAvatarUrl } from "@/lib/avatar";
import { requireUser } from "@/lib/dal";
import { DashNav } from "./DashNav";

// Khu quản lý luôn render theo từng người dùng, không có phần tĩnh đáng để prerender
export const instant = false;

export default async function DashboardLayout({ children }: LayoutProps<"/quan-ly">) {
  const user = await requireUser();
  return (
    <div className="br-theme relative isolate flex min-h-screen flex-1 flex-col">
      <Backdrop fixed />
      <header className="ui-header sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <Logo href="/quan-ly" />
          <DashNav />
          <div className="flex items-center gap-3 text-sm">
            {user.role === "ADMIN" && (
              <Link href="/admin" className="rounded-full border border-stone-200 px-3 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50">
                Quản trị
              </Link>
            )}
            <Link href="/quan-ly/tai-khoan" className="flex items-center gap-2 rounded-full transition hover:opacity-80" title="Tài khoản">
              <UserAvatar url={userAvatarUrl(user.avatarKey)} name={user.name || user.email} size={32} className="shadow-sm ring-2 ring-stone-200" />
              <span className="hidden max-w-28 truncate font-semibold text-stone-700 2xl:inline">{user.name}</span>
            </Link>
            <form action={logout}>
              <button className="whitespace-nowrap rounded-full px-3 py-1.5 font-semibold text-stone-500 transition hover:bg-stone-100 hover:text-stone-900">Đăng xuất</button>
            </form>
          </div>
        </div>
        <DashNav mobile />
        <span className="ui-progress" aria-hidden />
      </header>
      <main className="ui-page mx-auto w-full max-w-6xl flex-1 px-5 py-10">{children}</main>
    </div>
  );
}
