import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { dayKey } from "@/lib/booking";
import { CONTRACT_STATUS, contractMessage, formatDateTimeVN, formatDateVN, formatVnd, type ContractStatusKey } from "@/lib/contracts";
import { contractLink, myContractProfile } from "@/lib/contracts-server";
import { db } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/studio-tags";
import { ContractDocument } from "@/components/studio/ContractDocument";
import { DangerActions, PaidToggle, ShareContract } from "../ContractActions";
import { Icon } from "@/components/MenuIcon";

export const metadata: Metadata = { title: "Hợp đồng" };

export default async function ContractDetailPage({ params, searchParams }: PageProps<"/quan-ly/studio/hop-dong/[id]">) {
  const [profile, { id }, sp] = await Promise.all([myContractProfile(), params, searchParams]);
  const c = await db.studioContract.findFirst({
    where: { id, profileId: profile.id },
    include: { payments: { orderBy: { sortOrder: "asc" } }, booking: { select: { id: true, startAt: true } } },
  });
  if (!c) notFound();
  const status = c.status as ContractStatusKey;
  const st = CONTRACT_STATUS[status];
  const link = contractLink(c.token);
  const paid = c.payments.reduce((s, p) => s + (p.paidAt ? p.amountVnd : 0), 0);
  const saved = typeof sp["da-luu"] === "string" ? sp["da-luu"] : "";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/quan-ly/studio/hop-dong" className="text-sm font-semibold text-stone-500 hover:text-stone-900">
          ← Hợp đồng & thanh toán
        </Link>
        <h1 className="mt-2 flex flex-wrap items-center gap-3 text-2xl font-bold sm:text-3xl">
          {c.clientName}
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${st.chip}`}>{st.label}</span>
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Số {c.number} · {c.title}
          {c.booking && (
            <>
              {" · "}
              <Link href={`/quan-ly/studio/lich?thang=${dayKey(c.booking.startAt).slice(0, 7)}&ngay=${dayKey(c.booking.startAt)}#chi-tiet`} className="font-semibold text-rose-600 hover:underline">
                Xem lịch hẹn
              </Link>
            </>
          )}
        </p>
      </div>

      {saved && (
        <p className={`rounded-2xl px-4 py-3 text-sm ring-1 ${saved === "ky-lai" ? "bg-amber-50 text-amber-900 ring-amber-200" : "bg-emerald-50 text-emerald-800 ring-emerald-200"}`}>
          {saved === "ky-lai" ? "✓ Đã lưu. Nội dung đã đổi nên chữ ký cũ được gỡ: gửi lại link để khách ký bản mới." : "✓ Đã lưu hợp đồng. Gửi link cho khách để xem và ký online."}
        </p>
      )}

      {status !== "CANCELLED" && (
        <section className="card space-y-3 !p-4 sm:!p-6">
          <h2 className="font-bold">{status === "SIGNED" ? "Khách đã ký" : "Gửi khách xem & ký"}</h2>
          <p className="text-sm text-stone-600">
            {status === "SIGNED"
              ? `${c.signedName} đã ký lúc ${formatDateTimeVN(c.signedAt!)}. Khách vẫn mở link để xem lại và quét mã QR các đợt còn lại.`
              : c.viewedAt
                ? `Khách đã mở xem lúc ${formatDateTimeVN(c.viewedAt)}, chưa ký.`
                : "Khách mở link trên điện thoại, đọc hợp đồng, ký tên bằng ngón tay và quét mã QR để chuyển cọc."}
          </p>
          <ShareContract id={c.id} link={link} message={contractMessage(c, profile.displayName, link)} />
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
            <a href={`/hop-dong/${c.token}`} target="_blank" rel="noopener noreferrer" className="text-sky-700 hover:underline">
              <Icon name="eye" /> Xem như khách
            </a>
            <a href={`/api/hop-dong/${c.token}/pdf`} className="text-sky-700 hover:underline">
              <Icon name="download" /> Tải PDF
            </a>
            <Link href={`/quan-ly/studio/hop-dong/${c.id}/sua`} className="text-stone-700 hover:underline">
              <Icon name="edit" /> Sửa hợp đồng
            </Link>
          </div>
        </section>
      )}

      <section className="card !p-4 sm:!p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-bold"><Icon name="wallet" /> Thanh toán</h2>
          <p className="text-sm tabular-nums text-stone-600">
            Đã thu <b className="text-emerald-700">{formatVnd(paid)}</b> / {formatVnd(c.totalVnd)}
          </p>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-100">
          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, Math.round((paid / Math.max(1, c.totalVnd)) * 100))}%` }} />
        </div>
        <ul className="mt-4 space-y-2">
          {c.payments.map((p, i) => (
            <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl bg-stone-50 px-3.5 py-3 ring-1 ring-stone-200/70">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-stone-900">
                  Đợt {i + 1}: {p.label}
                </p>
                <p className="text-xs text-stone-500">
                  <b className="tabular-nums text-stone-800">{formatVnd(p.amountVnd)}</b>
                  {p.paidAt ? ` · nhận ${formatDateVN(p.paidAt)}` : p.dueDate ? ` · hạn ${formatDateVN(p.dueDate)}` : ""}
                </p>
              </div>
              <PaidToggle id={p.id} paid={!!p.paidAt} />
            </li>
          ))}
        </ul>
        {!profile.bankAccountNo && (
          <p className="mt-3 text-xs text-amber-800">
            Chưa có tài khoản nhận tiền nên khách chưa thấy mã QR.{" "}
            <Link href="/quan-ly/studio/hop-dong/cai-dat" className="font-semibold text-rose-600 hover:underline">
              Nhập tài khoản →
            </Link>
          </p>
        )}
      </section>

      <ContractDocument
        c={{ ...c, status }}
        party={{
          displayName: profile.displayName,
          roleLabel: ROLE_LABEL[profile.role],
          phone: profile.contractPhone ?? profile.contactZalo,
          address: profile.contractAddress,
          bankBin: profile.bankBin,
          bankAccountNo: profile.bankAccountNo,
          bankAccountName: profile.bankAccountName,
        }}
      />

      <DangerActions id={c.id} cancelled={status === "CANCELLED"} />
    </div>
  );
}
