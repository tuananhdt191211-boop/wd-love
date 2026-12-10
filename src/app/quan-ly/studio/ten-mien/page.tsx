import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TXT_PREFIX, domainConfig, isApex } from "@/lib/custom-domain";
import { requireUser } from "@/lib/dal";
import { db } from "@/lib/db";
import { CopyButton } from "@/templates/CopyButton";
import { DomainActions, DomainForm } from "./DomainForms";
import { Icon } from "@/components/MenuIcon";

export const metadata: Metadata = { title: "Tên miền riêng" };

export default async function StudioDomainPage() {
  const user = await requireUser();
  const profile = await db.creatorProfile.findUnique({
    where: { userId: user.id },
    select: { id: true, role: true, username: true, domain: true },
  });
  if (!profile) redirect("/quan-ly/studio");
  if (profile.role === "CLIENT") notFound();
  const cfg = await domainConfig();
  const d = profile.domain;

  const records = d && cfg
    ? [
        isApex(d.host)
          ? { type: "A", name: d.host, value: cfg.ip ?? `(IP của ${cfg.target})` }
          : { type: "CNAME", name: d.host, value: cfg.target },
        { type: "TXT", name: `${TXT_PREFIX}.${d.host}`, value: d.token },
      ]
    : [];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link href="/quan-ly/studio" className="text-sm font-semibold text-stone-500 hover:text-stone-900">
          ← Studio của tôi
        </Link>
        <h1 className="mt-2 text-3xl font-bold"><Icon name="domain" /> Tên miền riêng</h1>
        <p className="mt-1 text-sm text-stone-600">
          Khách mở <b>album.tenstudio.vn</b> là thấy trang Studio của bạn, album nằm ở <b>album.tenstudio.vn/ten-album</b>. Có HTTPS
          tự động, miễn phí.
        </p>
      </div>

      {!cfg ? (
        <section className="card text-sm text-stone-600">Tính năng đang chờ quản trị viên bật. Bạn quay lại sau nhé.</section>
      ) : (
        <>
          <section className="card">
            <h2 className="font-bold">1. Tên miền của bạn</h2>
            <p className="mb-3 mt-1 text-xs text-stone-500">
              Nên dùng một tên miền con như <b>album.</b>tenstudio.vn để giữ nguyên website và email đang chạy trên tên miền chính.
            </p>
            <DomainForm current={d?.host ?? ""} />
          </section>

          {d && (
            <section className="card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold">2. Thêm bản ghi DNS</h2>
                {d.verifiedAt ? (
                  <span className="whitespace-nowrap rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">✓ Đang hoạt động</span>
                ) : (
                  <span className="whitespace-nowrap rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">Chờ xác minh</span>
                )}
              </div>
              <p className="mb-3 mt-1 text-xs text-stone-500">
                Vào trang quản lý tên miền (Mắt Bão, PA Việt Nam, Tenten, Cloudflare…), thêm hai bản ghi dưới đây. Dùng Cloudflare thì
                để đám mây <b>màu xám (DNS only)</b>, không bật proxy.
              </p>
              <div className="space-y-2">
                {records.map((r) => (
                  <div key={r.type} className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-stone-900 px-2 py-0.5 text-xs font-bold text-white">{r.type}</span>
                      <span className="min-w-0 break-all font-mono text-xs">{r.name}</span>
                      <CopyButton text={r.name} label="Chép tên" className="!mt-0 text-stone-600" />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-stone-500">Giá trị:</span>
                      <span className="min-w-0 break-all font-mono text-xs font-semibold">{r.value}</span>
                      <CopyButton text={r.value} label="Chép giá trị" className="!mt-0 text-stone-600" />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-stone-500">
                Nhiều nơi chỉ cần nhập phần đầu của tên (vd <b>{records[0]?.name.split(".")[0]}</b> thay vì cả tên miền).
              </p>
              {d.lastError && !d.verifiedAt && <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{d.lastError}</p>}
              <DomainActions verified={!!d.verifiedAt} />
              {d.verifiedAt && (
                <p className="mt-4 text-sm">
                  Trang của bạn:{" "}
                  <a href={`https://${d.host}`} target="_blank" rel="noopener" className="font-semibold text-rose-600 underline">
                    https://{d.host}
                  </a>{" "}
                  <span className="text-xs text-stone-500">(lần mở đầu tiên có thể chậm vài giây để cấp chứng chỉ HTTPS)</span>
                </p>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
