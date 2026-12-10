import type { Metadata } from "next";
import Link from "next/link";
import { defaultTerms } from "@/lib/contracts";
import { myContractProfile } from "@/lib/contracts-server";
import { db } from "@/lib/db";
import { ContractSettingsForm, PackageList } from "../SettingsForms";
import { Icon } from "@/components/MenuIcon";

export const metadata: Metadata = { title: "Gói & cài đặt hợp đồng" };

export default async function ContractSettingsPage() {
  const profile = await myContractProfile();
  const packages = await db.studioPackage.findMany({
    where: { profileId: profile.id },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, name: true, priceVnd: true, details: true },
  });
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link href="/quan-ly/studio/hop-dong" className="text-sm font-semibold text-stone-500 hover:text-stone-900">
          ← Hợp đồng & thanh toán
        </Link>
        <h1 className="mt-2 text-3xl font-bold"><Icon name="settings" /> Gói & cài đặt</h1>
      </div>
      <section className="card">
        <h2 className="font-bold"><Icon name="box" /> Gói dịch vụ</h2>
        <p className="mb-4 mt-1 text-xs text-stone-500">Khi lập hợp đồng, chạm một gói là thêm ngay hạng mục, giá và quyền lợi.</p>
        <PackageList packages={packages} />
      </section>
      <section className="card">
        <ContractSettingsForm
          initial={{
            bankBin: profile.bankBin ?? "",
            bankAccountNo: profile.bankAccountNo ?? "",
            bankAccountName: profile.bankAccountName ?? "",
            contractPhone: profile.contractPhone ?? profile.contactZalo ?? "",
            contractAddress: profile.contractAddress ?? "",
            contractTerms: profile.contractTerms ?? "",
            defaultTerms: defaultTerms(profile.role),
          }}
        />
      </section>
    </div>
  );
}
