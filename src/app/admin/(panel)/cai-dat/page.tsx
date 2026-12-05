import { requireAdmin } from "@/lib/dal";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/site";
import { PaymentSettingsForm } from "./PaymentSettingsForm";

export const metadata = { title: "Cài đặt" };

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await getSettings();
  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Cài đặt thanh toán</h1>
        <p className="mt-1 text-sm text-stone-500">Lưu là có hiệu lực ngay, không cần khởi động lại máy chủ.</p>
      </div>
      <PaymentSettingsForm initial={settings} webhookUrl={`${siteUrl()}/api/thanh-toan/sepay`} />
    </div>
  );
}
