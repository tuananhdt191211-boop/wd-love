import Link from "next/link";
import QRCode from "qrcode";
import { cancelMyOrder, startUpgrade } from "@/app/actions/payment";
import type { Plan } from "@/generated/prisma/enums";
import { getMyWedding } from "@/lib/dal";
import { db } from "@/lib/db";
import { isOrderExpired, paymentAccount } from "@/lib/payments";
import { planFeatures } from "@/lib/plan-features";
import { PLANS, formatVnd, upgradePrice, upgradesFrom } from "@/lib/plans";
import { supportZalo } from "@/lib/settings";
import { vietQrPayload } from "@/lib/vietqr";
import { CopyButton } from "@/templates/CopyButton";
import { PaymentWatcher } from "./PaymentWatcher";
import { Icon } from "@/components/MenuIcon";

export const metadata = { title: "Nâng cấp gói" };

export default async function UpgradePage({ params, searchParams }: PageProps<"/quan-ly/[id]/nang-cap">) {
  const { id } = await params;
  const { don } = await searchParams;
  const wedding = await getMyWedding(id);
  const back = `/quan-ly/${wedding.id}`;
  const code = typeof don === "string" ? don.slice(0, 20) : null;
  const order = code
    ? await db.order.findFirst({
        where: { code, weddingId: wedding.id },
        select: { code: true, plan: true, amount: true, status: true, paidAmount: true, createdAt: true },
      })
    : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link href={back} className="text-sm text-stone-500 hover:text-stone-800">
          ← {wedding.groomName} &amp; {wedding.brideName}
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Nâng cấp gói</h1>
        <p className="mt-1 text-sm text-stone-500">
          Đang dùng gói <b>{PLANS[wedding.plan].label}</b>. Trả một lần cho đám cưới này, không gia hạn.
        </p>
      </div>
      {order ? <OrderView order={order} weddingId={wedding.id} back={back} /> : <PlanPicker weddingId={wedding.id} plan={wedding.plan} />}
    </div>
  );
}

async function PlanPicker({ weddingId, plan }: { weddingId: string; plan: Plan }) {
  const options = upgradesFrom(plan);
  const account = await paymentAccount();
  const zalo = await supportZalo();
  if (!options.length)
    return (
      <div className="card text-center">
        <p className="text-lg font-semibold">Bạn đang dùng gói cao nhất ★</p>
        {zalo && (
          <p className="mt-2 text-sm text-stone-600">
            Cần chỉnh thiệp theo ý? Nhắn Zalo hỗ trợ:{" "}
            <a href={zalo.url} target="_blank" rel="noreferrer" className="font-semibold text-brand">
              {zalo.phone}
            </a>
          </p>
        )}
      </div>
    );

  return (
    <>
      {!account && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Thanh toán trực tuyến đang tạm dừng để bảo trì. {zalo ? `Vui lòng nhắn Zalo ${zalo.phone} để được nâng cấp.` : "Vui lòng quay lại sau."}
        </p>
      )}
      <div className={`grid gap-5 ${options.length > 1 ? "md:grid-cols-2" : ""}`}>
        {options.map((target) => {
          const price = upgradePrice(plan, target);
          const full = PLANS[target].price;
          return (
            <form
              key={target}
              action={startUpgrade.bind(null, weddingId, target)}
              className={`card flex flex-col ${target === "VIP" ? "border-amber-300 bg-gradient-to-b from-amber-50 to-white" : ""}`}
            >
              <h2 className="text-xl font-bold">
                <Icon name={target === "VIP" ? "crown" : "star"} />{" "}
                {PLANS[target].label}
              </h2>
              <p className="mt-2">
                <span className="text-3xl font-bold">{formatVnd(price)}</span>
                {price < full && <span className="ml-2 text-sm text-stone-400 line-through">{formatVnd(full)}</span>}
              </p>
              {price < full && <p className="text-xs text-stone-500">Chỉ trả phần chênh lệch so với gói hiện tại</p>}
              <ul className="mt-4 flex-1 space-y-2 text-sm text-stone-700">
                {planFeatures(target).map((f) => (
                  <li key={f} className="flex gap-2">
                    <span className="text-emerald-600">✓</span>
                    {f}
                  </li>
                ))}
              </ul>
              <button disabled={!account} className="btn-primary mt-6 w-full disabled:opacity-50">
                Thanh toán {formatVnd(price)}
              </button>
            </form>
          );
        })}
      </div>
    </>
  );
}

type OrderInfo = { code: string; plan: Plan; amount: number; status: string; paidAmount: number | null; createdAt: Date };

async function OrderView({ order, weddingId, back }: { order: OrderInfo; weddingId: string; back: string }) {
  const zalo = await supportZalo();
  if (order.status === "PAID")
    return (
      <div className="card text-center">
        <p className="text-4xl"><Icon name="sparkle" /></p>
        <h2 className="mt-2 text-xl font-bold">Đã nâng cấp lên {PLANS[order.plan].label}</h2>
        <p className="mt-1 text-sm text-stone-600">Cảm ơn bạn! Mọi quyền lợi của gói đã được mở cho thiệp này.</p>
        <Link href={back} className="btn-primary mt-6 inline-block">
          Quay lại sửa thiệp
        </Link>
      </div>
    );

  const account = await paymentAccount();
  const expired = isOrderExpired(order.createdAt);
  if (order.status === "CANCELLED" || expired || !account)
    return (
      <div className="card text-center">
        <p className="font-semibold">{order.status === "CANCELLED" ? "Đơn này đã hủy." : "Đơn này đã hết hạn."}</p>
        <p className="mt-1 text-sm text-stone-600">
          Nếu bạn đã chuyển khoản cho mã <b>{order.code}</b>, đừng lo: {zalo ? `nhắn Zalo ${zalo.phone} kèm ảnh biên lai` : "liên hệ hỗ trợ kèm ảnh biên lai"} để được kích hoạt.
        </p>
        <Link href={`${back}/nang-cap`} className="btn-secondary mt-5 inline-block">
          Chọn lại gói
        </Link>
      </div>
    );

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
        <h2 className="text-lg font-semibold">
          Nâng cấp {PLANS[order.plan].label} · {formatVnd(order.amount)}
        </h2>
        <p className="mt-1 text-sm text-stone-500">Quét mã để app tự điền. Chuyển tay thì nhập đúng nội dung bên dưới.</p>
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
          <Icon name="warning" /> Giữ nguyên nội dung <b>{order.code}</b> để hệ thống nhận ra khoản chuyển của bạn.
        </p>
        <div className="mt-5">
          <PaymentWatcher code={order.code} initialPaid={order.paidAmount ?? 0} />
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 text-sm">
          <p className="text-stone-500">
            Quá 10 phút chưa cập nhật?{" "}
            {zalo ? (
              <a href={zalo.url} target="_blank" rel="noreferrer" className="font-semibold text-brand">
                Nhắn Zalo {zalo.phone}
              </a>
            ) : (
              "Chúng tôi sẽ đối soát và kích hoạt trong ngày."
            )}
          </p>
          <form action={cancelMyOrder.bind(null, weddingId, order.code)}>
            <button className="text-stone-500 hover:text-red-600">Hủy, chọn gói khác</button>
          </form>
        </div>
      </div>
    </div>
  );
}
