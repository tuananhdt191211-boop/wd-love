import Link from "next/link";
import { Suspense } from "react";
import { UserAvatar } from "@/components/UserAvatar";
import { homeFor } from "@/lib/auth-redirect";
import { userAvatarUrl } from "@/lib/avatar";
import { getCurrentUser } from "@/lib/dal";

function GuestLinks() {
  return (
    <>
      <Link href="/dang-nhap" className="whitespace-nowrap font-semibold text-stone-600 hover:text-stone-900">
        Đăng nhập
      </Link>
      <Link href="/dang-ky" className="btn-primary whitespace-nowrap px-4 py-2 text-sm">
        Tạo thiệp
      </Link>
    </>
  );
}

async function AccountLinks() {
  const user = await getCurrentUser();
  if (!user) return <GuestLinks />;
  return (
    <>
      <Link href={homeFor(user.role)} className="btn-primary whitespace-nowrap px-4 py-2 text-sm">
        {user.role === "ADMIN" ? "Trang quản trị" : "Thiệp của tôi"}
      </Link>
      <Link href="/quan-ly/tai-khoan" title="Tài khoản" className="rounded-full transition hover:opacity-80">
        <UserAvatar url={userAvatarUrl(user.avatarKey)} name={user.name || user.email} size={34} className="ring-2 ring-white shadow-sm" />
      </Link>
    </>
  );
}

/**
 * Nút tài khoản trên header các trang công khai. Phần đọc cookie nằm trong Suspense
 * nên trang vẫn prerender tĩnh; khách chưa đăng nhập thấy ngay nút Đăng nhập / Tạo thiệp.
 */
export function HeaderAccount() {
  return (
    <div className="flex items-center gap-3 text-sm">
      <Suspense fallback={<GuestLinks />}>
        <AccountLinks />
      </Suspense>
    </div>
  );
}
