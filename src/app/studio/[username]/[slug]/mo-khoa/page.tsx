import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Suspense } from "react";
import { cancelStudioUnlock } from "@/app/actions/studio";
import { PaymentWatcher } from "@/app/quan-ly/[id]/nang-cap/PaymentWatcher";
import { SiteFooter, SiteHeader } from "@/components/site/Brand";
import { GallerySkeleton } from "@/components/studio/StudioServer";
import { db } from "@/lib/db";
import { isOrderExpired, paymentAccount } from "@/lib/payments";
import { supportZalo } from "@/lib/settings";
import { formatVnd } from "@/lib/plans";
import { readVisitorId } from "@/lib/studio-access";
import { vietQrPayload } from "@/lib/vietqr";
import { CopyButton } from "@/templates/CopyButton";
import { Icon } from "@/components/MenuIcon";

// Mã QR theo từng đơn của từng trình duyệt: không prerender
export const instant = false;

export const metadata: Metadata = { title: "Mở khóa tải bản gốc", robots: { index: false, follow: false } };

/** Đơn của chính trình duyệt này (cookie `vid`); trong Suspense vì đọc cookie */
async function Checkout({ code, back }: { code: string; back: string }) {
  const vid = await readVisitorId();
  const order = vid
    ? await db.studioOrder.findFirst({
        where: { code, visitorId: vid },
        select: { code: true, amount: true, paidAmount: true, status: true, createdAt: true, album: { select: { title: true } } },
      })
    : null;
  if (!order) notFound();

  if (order.status === "PAID") {
    return (
      <div className="card text-center">
        <p className="text-4xl"><Icon name="sparkle" /></p>
        <h1 className="mt-3 text-xl font-bold">Đã mở khóa tải bản gốc</h1>
        <p className="mt-1 text-sm text-stone-600">Mở từng ảnh trong album {order.album.title} và bấm “<Icon name="download" /> Tải bản gốc”.</p>
        <Link href={back} className="btn-primary mt-5">
          Về album
        </Link>
      </div>
    );
  }

  const [account, zalo] = await Promise.all([paymentAccount(), supportZalo()]);
  if (order.status === "CANCELLED" || isOrderExpired(order.createdAt) || !account) {
    return (
      <div className="card text-center">
        <p className="font-semibold">{order.status === "CANCELLED" ? "Đơn này đã hủy." : "Đơn này đã hết hạn."}</p>
        <p className="mt-1 text-sm text-stone-600">
          Nếu bạn đã chuyển khoản cho mã <b>{order.code}</b>, {zalo ? `nhắn Zalo ${zalo.phone} kèm ảnh biên lai` : "liên hệ hỗ trợ kèm ảnh biên lai"}.
        </p>
        <Link href={back} className="btn-secondary mt-5">
          Về album
        </Link>
      </div>
    );
  }

  const remaining = order.amount - (order.paidAmount ?? 0);
  const qr = await QRCode.toString(vietQrPayload(account.bin, account.account, order.code, remaining), {
    type: "svg",
    margin: 1,
    width: 240,
    errorCorrectionLevel: "M",
  });
  const rows: [string, string, boolean][] = [
    ["Ngân hàng", account.bank, false],
    ["Số tài khoản", account.account, true],
    ["Chủ tài khoản", account.holder, false],
    ["Số tiền", formatVnd(remaining), false],
    ["Nội dung", order.code, true],
  ];

  return (
    <div className="card grid gap-8 md:grid-cols-[auto_1fr]">
      <div className="text-center">
        <div
          className="mx-auto w-60 rounded-xl border border-stone-200 bg-white p-2 [&_svg]:h-auto [&_svg]:w-full"
          // SVG do thư viện qrcode sinh từ nội dung VietQR
          dangerouslySetInnerHTML={{ __html: qr }}
        />
        <p className="mt-2 text-xs text-stone-500">Mở app ngân hàng → Quét mã QR</p>
      </div>
      <div>
        <h1 className="text-lg font-semibold">
          Mở khóa tải bản gốc · {formatVnd(order.amount)}
        </h1>
        <p className="mt-1 text-sm text-stone-500">Album {order.album.title}. Quét mã để app tự điền, chuyển tay thì nhập đúng nội dung.</p>
        <dl className="mt-4 divide-y divide-stone-100 rounded-xl border border-stone-200 text-sm">
          {rows.map(([k, v, copy]) => (
            <div key={k} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <dt className="text-stone-500">{k}</dt>
              <dd className="flex items-center gap-2 text-right font-semibold">
                <span className={k === "Nội dung" ? "font-mono text-base text-brand" : ""}>{v}</span>
                {copy && <CopyButton text={v} label="Chép" className="!mt-0 px-2.5 !py-0.5 text-stone-500" />}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-amber-800">
          <Icon name="warning" /> Giữ nguyên nội dung <b>{order.code}</b>. Quyền tải gắn với trình duyệt này, hãy mở album bằng chính trình duyệt đang dùng.
        </p>
        <div className="mt-5">
          <PaymentWatcher code={order.code} initialPaid={order.paidAmount ?? 0} statusUrl={`/api/studio/don/${order.code}`} />
        </div>
        <form action={cancelStudioUnlock.bind(null, order.code)} className="mt-6 border-t border-stone-100 pt-4 text-right text-sm">
          <button className="text-stone-500 hover:text-red-600">Hủy đơn</button>
        </form>
      </div>
    </div>
  );
}

export default async function StudioUnlockPage({ params, searchParams }: PageProps<"/studio/[username]/[slug]/mo-khoa">) {
  const [{ username, slug }, sp] = await Promise.all([params, searchParams]);
  const code = typeof sp.don === "string" && /^WDS[A-Z0-9]{6}$/.test(sp.don) ? sp.don : null;
  if (!code) notFound();
  const back = `/studio/${username}/${slug}`;
  return (
    <div className="br-theme relative isolate flex min-h-screen flex-col">
      <SiteHeader active="kham-pha" />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-16 pt-10">
        <Link href={back} className="text-sm font-semibold text-rose-600 hover:underline">
          ← Về album
        </Link>
        <div className="mt-4">
          <Suspense fallback={<GallerySkeleton />}>
            <Checkout code={code} back={back} />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
