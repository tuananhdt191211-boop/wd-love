import { AI_PRESETS, MAX_AI_FALLBACKS, aiHealth, parseFallbacks } from "@/lib/ai";
import { requireAdmin } from "@/lib/dal";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/site";
import { AiSettingsForm } from "./AiSettingsForm";
import { LoginSettingsForm } from "./LoginSettingsForm";
import { DomainSettingsForm } from "./DomainSettingsForm";
import { DriveSettingsForm } from "./DriveSettingsForm";
import { JamendoSettingsForm } from "./JamendoSettingsForm";
import { MapsSettingsForm } from "./MapsSettingsForm";
import { PaymentSettingsForm } from "./PaymentSettingsForm";

export const metadata = { title: "Cài đặt" };

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await getSettings();
  const aiProviders = [{ baseUrl: settings.AI_BASE_URL, apiKey: settings.AI_API_KEY, model: settings.AI_MODEL }, ...parseFallbacks(settings.AI_FALLBACKS)];
  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Cài đặt thanh toán</h1>
        <p className="mt-1 text-sm text-stone-500">Lưu là có hiệu lực ngay, không cần khởi động lại máy chủ.</p>
      </div>
      <PaymentSettingsForm initial={settings} webhookUrl={`${siteUrl()}/api/thanh-toan/sepay`} />

      <div className="pt-6">
        <h1 className="text-2xl font-bold">Đăng nhập bằng Google / Facebook</h1>
        <p className="mt-1 text-sm text-stone-500">
          Khách bấm một nút là vào, không cần tạo mật khẩu. Để trống thì nút tương ứng không hiện ở trang đăng nhập.
        </p>
      </div>
      <LoginSettingsForm
        site={siteUrl()}
        initial={{
          GOOGLE_CLIENT_ID: settings.GOOGLE_CLIENT_ID,
          GOOGLE_CLIENT_SECRET: settings.GOOGLE_CLIENT_SECRET,
          FACEBOOK_APP_ID: settings.FACEBOOK_APP_ID,
          FACEBOOK_APP_SECRET: settings.FACEBOOK_APP_SECRET,
          SUPPORT_EMAIL: settings.SUPPORT_EMAIL,
        }}
      />

      <div className="pt-6">
        <h1 className="text-2xl font-bold">Google Maps (Dịch vụ cưới)</h1>
        <p className="mt-1 text-sm text-stone-500">
          Hiện sao và số đánh giá Google của các nhà cung cấp, và gợi ý thêm địa điểm từ Google Maps quanh khu vực khách chọn.
        </p>
      </div>
      <MapsSettingsForm initial={settings.GOOGLE_MAPS_API_KEY} />

      <div className="pt-6" id="jamendo">
        <h1 className="text-2xl font-bold">Kho nhạc Jamendo</h1>
        <p className="mt-1 text-sm text-stone-500">
          Cho admin và cô dâu chú rể tìm, nghe thử và thêm nhạc Creative Commons từ Jamendo chỉ với một chạm. Bài phát thẳng từ Jamendo, không tốn dung lượng lưu trữ.
        </p>
      </div>
      <JamendoSettingsForm initial={settings.JAMENDO_CLIENT_ID} />

      <div className="pt-6" id="google-drive">
        <h1 className="text-2xl font-bold">Nhập ảnh Studio từ Google Drive</h1>
        <p className="mt-1 text-sm text-stone-500">Thợ chụp dán link thư mục Drive hoặc bấm chọn ảnh trên Drive, máy chủ chép thẳng vào album, không phải tải về máy rồi tải lên lại.</p>
      </div>
      <DriveSettingsForm
        site={siteUrl()}
        hasLogin={!!settings.GOOGLE_CLIENT_ID}
        initial={{ GOOGLE_DRIVE_API_KEY: settings.GOOGLE_DRIVE_API_KEY, GOOGLE_PROJECT_NUMBER: settings.GOOGLE_PROJECT_NUMBER }}
      />

      <div className="pt-6" id="ten-mien">
        <h1 className="text-2xl font-bold">Tên miền riêng cho Studio</h1>
        <p className="mt-1 text-sm text-stone-500">Thợ chụp, họa sĩ gắn tên miền của họ (vd album.tenstudio.vn) để khách mở thẳng trang Studio và album.</p>
      </div>
      <DomainSettingsForm initial={{ CUSTOM_DOMAIN_TARGET: settings.CUSTOM_DOMAIN_TARGET, CUSTOM_DOMAIN_IP: settings.CUSTOM_DOMAIN_IP }} />

      <div className="pt-6" id="ai">
        <h1 className="text-2xl font-bold">Trợ lý AI</h1>
        <p className="mt-1 text-sm text-stone-500">Dùng AI miễn phí của bên thứ ba (Gemini, Groq, OpenRouter) hoặc tự chạy Ollama. Thêm AI dự phòng để khi AI chính hết lượt, hết hạn khóa hay lỗi, hệ thống tự chuyển sang AI kế tiếp. Lưu là có hiệu lực ngay.</p>
      </div>
      <AiSettingsForm presets={AI_PRESETS} initial={aiProviders} health={aiHealth(aiProviders)} maxFallbacks={MAX_AI_FALLBACKS} />
    </div>
  );
}
