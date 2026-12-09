import Link from "next/link";
import { Suspense } from "react";
import { AccountMenu } from "@/components/AccountMenu";
import { CREATE_HREF } from "@/lib/auth-redirect";
import { userAvatarUrl } from "@/lib/avatar";
import { getMenuUser } from "@/lib/dal";

function GuestLinks() {
  return (
    <>
      <Link href="/dang-nhap" className="whitespace-nowrap font-semibold text-stone-600 hover:text-stone-900">
        Đăng nhập
      </Link>
      <Link href={CREATE_HREF} className="btn-primary whitespace-nowrap px-4 py-2 text-sm">
        Tạo thiệp
      </Link>
    </>
  );
}

async function AccountLinks() {
  const me = await getMenuUser();
  if (!me) return <GuestLinks />;
  return (
    <>
      <span className="hidden lg:block">
        <Link href="/quan-ly" className="btn-primary whitespace-nowrap px-4 py-2 text-sm">
          Thiệp của tôi
        </Link>
      </span>
      <AccountMenu user={{ ...me, avatarUrl: userAvatarUrl(me.avatarKey) }} />
    </>
  );
}

/**
 * Nút tài khoản trên header các trang công khai. Phần đọc cookie nằm trong Suspense
 * nên trang vẫn prerender tĩnh; khách chưa đăng nhập thấy ngay nút Đăng nhập / Tạo thiệp.
 */
export function HeaderAccount() {
  return (
    <div className="web-only flex items-center gap-3 text-sm">
      <Suspense fallback={<GuestLinks />}>
        <AccountLinks />
      </Suspense>
    </div>
  );
}
