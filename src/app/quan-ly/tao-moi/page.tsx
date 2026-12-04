import { createWedding } from "@/app/actions/wedding";
import { emptyWeddingForm } from "@/lib/wedding-form";
import { getTemplate, isTemplateId } from "@/templates";
import { WeddingForm } from "../WeddingForm";

export const metadata = { title: "Tạo thiệp mới" };

export default async function NewWeddingPage({ searchParams }: PageProps<"/quan-ly/tao-moi">) {
  const { mau } = await searchParams;
  const defaults = emptyWeddingForm();
  // ?mau=<id> từ trang xem trước mẫu: chọn sẵn mẫu đó (thiệp mới là gói FREE nên chỉ nhận mẫu miễn phí)
  if (typeof mau === "string" && isTemplateId(mau) && !getTemplate(mau).premium) defaults.templateId = mau;

  return (
    <>
      <h1 className="mb-8 text-2xl font-bold">Tạo thiệp mới</h1>
      <div className="card">
        <WeddingForm action={createWedding} plan="FREE" submitLabel="Tạo thiệp" defaults={defaults} />
      </div>
    </>
  );
}
