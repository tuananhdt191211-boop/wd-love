import Link from "next/link";
import { Suspense } from "react";
import { AppBack } from "@/components/app/AppBack";
import { AccountMenu } from "@/components/AccountMenu";
import { Backdrop, Logo } from "@/components/site/Brand";
import { userAvatarUrl } from "@/lib/avatar";
import { getMenuUser, requireUser } from "@/lib/dal";
import { DashNav } from "./DashNav";
import { InstallBanner } from "@/components/pwa/InstallBanner";
import { needsAvatarSync } from "@/lib/avatar-sync";
import { AvatarSync } from "./AvatarSync";

// Trang trong khu quản lý tự đọc dữ liệu theo người dùng (không validate instant ở dev);
// riêng layout không chờ dữ liệu nào: phần theo người dùng nằm trong <Suspense>, nên chạm vào là khung trang + loading.tsx hiện ngay.
export const instant = false;

/** Ảnh đại diện + menu tài khoản: đọc theo người đang đăng nhập, stream sau khung trang */
async function Account() {
  const me = await getMenuUser();
  return me ? <AccountMenu user={{ ...me, avatarUrl: userAvatarUrl(me.avatarKey) }} /> : null;
}

/**
 * Chặn người chưa đăng nhập (proxy.ts đã chuyển hướng theo cookie; mỗi trang cũng tự kiểm tra qua DAL)
 * và đồng bộ ảnh đại diện một lần nếu đang lệch.
 */
async function SessionCheck() {
  const user = await requireUser();
  return (await needsAvatarSync(user.id)) ? <AvatarSync /> : null;
}

export default function DashboardLayout({ children }: LayoutProps<"/quan-ly">) {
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
            <Suspense fallback={<span className="block h-9 w-9 rounded-full bg-stone-200/70" aria-hidden />}>
              <Account />
            </Suspense>
          </div>
        </div>
        <DashNav mobile />
        <span className="ui-progress" aria-hidden />
      </header>
      <main className="ui-page mx-auto w-full max-w-6xl flex-1 px-5 py-10">
        <InstallBanner />
        <Suspense fallback={null}>
          <SessionCheck />
        </Suspense>
        {children}
      </main>
    </div>
  );
}
