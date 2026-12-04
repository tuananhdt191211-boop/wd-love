import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { requireUser } from "@/lib/dal";
import { SITE_NAME } from "@/lib/site";

// Khu quản lý luôn render theo từng người dùng, không có phần tĩnh đáng để prerender
export const instant = false;

export default async function DashboardLayout({ children }: LayoutProps<"/quan-ly">) {
  const user = await requireUser();
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/quan-ly" className="text-lg font-bold text-brand">
            {SITE_NAME}
          </Link>
          <div className="flex items-center gap-4 text-sm">
            {user.role === "ADMIN" && (
              <Link href="/admin" className="rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold text-white">
                Quản trị
              </Link>
            )}
            <span className="hidden text-stone-600 sm:inline">{user.name}</span>
            <form action={logout}>
              <button className="font-semibold text-stone-600 hover:text-stone-900">Đăng xuất</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">{children}</main>
    </div>
  );
}
