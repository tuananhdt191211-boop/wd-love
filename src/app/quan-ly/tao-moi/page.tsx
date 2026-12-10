import { createWedding } from "@/app/actions/wedding";
import { requireUser } from "@/lib/dal";
import { getLibraryTracks } from "@/lib/music";
import { initialPlan, PLANS } from "@/lib/plans";
import { emptyWeddingForm } from "@/lib/wedding-form";
import { getTemplate, isTemplateId } from "@/templates";
import { WeddingForm } from "../WeddingForm";

export const metadata = { title: "Tạo thiệp mới" };

export default async function NewWeddingPage({ searchParams }: PageProps<"/quan-ly/tao-moi">) {
  const [{ mau, lang }, user, library] = await Promise.all([searchParams, requireUser(), getLibraryTracks()]);
  // Người dùng thường bắt đầu ở FREE, admin ở PREMIUM
  const plan = initialPlan(user.role);
  const defaults = emptyWeddingForm();
  // ?mau=<id> từ trang xem trước mẫu: chọn sẵn mẫu đó nếu gói được phép dùng (cả khi khôi phục bản nháp)
  const picked = typeof mau === "string" && isTemplateId(mau) && (!getTemplate(mau).premium || PLANS[plan].premiumTemplates);
  if (picked) defaults.templateId = mau;
  // ?lang=en|both từ bản tiếng Anh của website: chọn sẵn ngôn ngữ thiệp
  if (lang === "en" || lang === "both") defaults.lang = lang;

  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">Tạo thiệp mới</h1>
      <p className="mb-8 text-sm text-stone-500">
        Điền lần lượt từng bước, thiệp bên cạnh cập nhật ngay khi bạn gõ. Chỉ cần tên, ngày giờ và địa điểm là tạo được thiệp,
        phần còn lại bổ sung sau cũng được.
      </p>
      <div className="card">
        <WeddingForm
          action={createWedding}
          plan={plan}
          submitLabel="Tạo thiệp"
          defaults={defaults}
          library={library}
          draftKey={`wedding-draft:${user.id}:new`}
          pickedTemplate={picked}
        />
      </div>
    </>
  );
}
