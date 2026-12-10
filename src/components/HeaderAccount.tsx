import Link from "next/link";
import { Suspense } from "react";
import { AccountMenu } from "@/components/AccountMenu";
import { CREATE_HREF } from "@/lib/auth-redirect";
import { userAvatarUrl } from "@/lib/avatar";
import { getMenuUser } from "@/lib/dal";
import { SITE_TEXT, hrefIn, type SiteLang } from "@/lib/site-lang";

function GuestLinks({ lang }: { lang: SiteLang }) {
  return (
    <>
      <Link href={hrefIn(lang, "/dang-nhap")} className="whitespace-nowrap font-semibold text-stone-600 hover:text-stone-900">
        {SITE_TEXT[lang].login}
      </Link>
      <Link href={hrefIn(lang, CREATE_HREF)} className="btn-primary whitespace-nowrap px-4 py-2 text-sm">
        {SITE_TEXT[lang].create}
      </Link>
    </>
  );
}

async function AccountLinks({ lang }: { lang: SiteLang }) {
  const me = await getMenuUser();
  if (!me) return <GuestLinks lang={lang} />;
  return (
    <>
      <span className="hidden lg:block">
        <Link href="/quan-ly" className="btn-primary whitespace-nowrap px-4 py-2 text-sm">
          {SITE_TEXT[lang].myInvitations}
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
export function HeaderAccount({ lang = "vi" }: { lang?: SiteLang }) {
  return (
    <div className="web-only flex items-center gap-3 text-sm">
      <Suspense fallback={<GuestLinks lang={lang} />}>
        <AccountLinks lang={lang} />
      </Suspense>
    </div>
  );
}
