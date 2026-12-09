import Link from "next/link";
import { AppBack } from "@/components/app/AppBack";
import { AccountMenu } from "@/components/AccountMenu";
import { Backdrop, Logo } from "@/components/site/Brand";
import { userAvatarUrl } from "@/lib/avatar";
import { getMenuUser, requireUser } from "@/lib/dal";
import { DashNav } from "./DashNav";
import { InstallBanner } from "@/components/pwa/InstallBanner";
import { needsAvatarSync } from "@/lib/avatar-sync";
import { AvatarSync } from "./AvatarSync";

// Khu quản lý luôn render theo từng người dùng, không có phần tĩnh đáng để prerender
export const instant = false;

export default async function DashboardLayout({ children }: LayoutProps<"/quan-ly">) {
  const user = await requireUser();
  const [me, unsynced] = await Promise.all([getMenuUser(), needsAvatarSync(user.id)]);
  return (
    <div className="br-theme relative isolate flex min-h-screen flex-1 flex-col">
      <Backdrop fixed />
      <header className="ui-header sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <div className="flex min-w-0 items-center gap-1">
            <AppBack />
            <Logo href="/" />
          </div>
          <DashNav />
          {/* Bản app: nút ＋ và tài khoản đã có trên thanh tab dưới đáy */}
          <div className="web-only flex items-center gap-2 text-sm">
            {/* btn-primary tự đặt display, nên ẩn/hiện bằng thẻ bọc ngoài */}
            <span className="hidden xl:block">
              <Link href="/quan-ly/tao-moi" className="btn-primary whitespace-nowrap px-4 py-2 text-sm">
                ＋ Tạo thiệp
              </Link>
            </span>
            {/* Màn hẹp hơn: nút tròn cho gọn chỗ */}
            <span className="xl:hidden">
              <Link href="/quan-ly/tao-moi" title="Tạo thiệp mới" aria-label="Tạo thiệp mới" className="btn-primary flex h-9 w-9 items-center justify-center !p-0 text-lg">
                ＋
              </Link>
            </span>
            <AccountMenu user={{ ...me!, avatarUrl: userAvatarUrl(me!.avatarKey) }} />
          </div>
        </div>
        <DashNav mobile />
        <span className="ui-progress" aria-hidden />
      </header>
      <main className="ui-page mx-auto w-full max-w-6xl flex-1 px-5 py-10">
        <InstallBanner />
        {unsynced && <AvatarSync />}
        {children}
      </main>
    </div>
  );
}
