import type { Metadata } from "next";
import { AppBack } from "@/components/app/AppBack";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { display, Logo } from "@/components/site/Brand";
import { privacyContacts } from "@/lib/settings";
import { SITE_NAME } from "@/lib/site";
import "../luxe.css";

export const metadata: Metadata = {
  title: "Chính sách quyền riêng tư",
  description: `${SITE_NAME} thu thập những dữ liệu nào, dùng để làm gì, chia sẻ với ai và cách yêu cầu xóa dữ liệu.`,
};

const UPDATED = "09/12/2026";

const TOC: [string, string][] = [
  ["thu-thap", "Dữ liệu chúng tôi thu thập"],
  ["muc-dich", "Chúng tôi dùng dữ liệu để làm gì"],
  ["google-facebook", "Đăng nhập bằng Google / Facebook"],
  ["cookie", "Cookie"],
  ["chia-se", "Chia sẻ với bên thứ ba"],
  ["luu-tru", "Lưu trữ và bảo mật"],
  ["quyen", "Quyền của bạn"],
  ["xoa-du-lieu", "Yêu cầu xóa dữ liệu"],
  ["lien-he", "Liên hệ"],
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-[var(--lx-line)] pt-10">
      <h2 className={`${display.className} text-2xl sm:text-3xl`}>{title}</h2>
      <div className="lx-prose mt-5">{children}</div>
    </section>
  );
}

/** Email + Zalo hỗ trợ do admin nhập ở /admin/cai-dat; đọc mỗi request */
async function Contacts() {
  await connection();
  const { email, zalo } = await privacyContacts().catch(() => ({ email: null, zalo: null }));
  if (!email && !zalo) {
    return <p>Kênh liên hệ đang được cập nhật và sẽ hiện tại đây.</p>;
  }
  return (
    <ul>
      {email && (
        <li>
          Email:{" "}
          <a href={`mailto:${email}`} className="text-[var(--lx-gold-hi)] underline underline-offset-4">
            {email}
          </a>
        </li>
      )}
      {zalo && (
        <li>
          Zalo:{" "}
          <a href={zalo.url} target="_blank" rel="noopener noreferrer" className="text-[var(--lx-gold-hi)] underline underline-offset-4">
            {zalo.phone}
          </a>
        </li>
      )}
    </ul>
  );
}

export default function PrivacyPage() {
  return (
    <div className="lx-page">
      <header className="lx-header sticky top-0 z-40 h-[64px]">
        <div className="mx-auto flex h-full max-w-4xl items-center justify-between px-5">
          <div className="flex min-w-0 items-center gap-1">
            <AppBack />
            <Logo />
          </div>
          <Link href="/" prefetch={false} className="text-[13px] text-stone-500 transition hover:text-[var(--lx-ink)]">
            ← Trang chủ
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-24 pt-14">
        <p className="br-eyebrow">Quyền riêng tư</p>
        <h1 className={`${display.className} mt-5 text-4xl leading-tight sm:text-5xl`}>
          Chính sách <em className="br-grad-text pr-1">quyền riêng tư</em>
        </h1>
        <p className="mt-4 text-sm text-stone-500">Cập nhật lần cuối: {UPDATED}</p>
        <p className="mt-6 leading-relaxed text-[var(--lx-ink)]/90">
          {SITE_NAME} giúp các cặp đôi tạo thiệp cưới online, album ảnh và trang Studio cho nhiếp ảnh gia. Trang này giải thích chúng tôi thu
          thập dữ liệu gì, dùng vào việc gì và bạn có quyền gì với dữ liệu của mình. Chúng tôi không bán dữ liệu cá nhân của bất kỳ ai.
        </p>

        <nav className="mt-10 rounded-2xl border border-[var(--lx-line)] bg-white p-5" aria-label="Mục lục">
          <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-[var(--lx-gold)]">Mục lục</p>
          <ol className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
            {TOC.map(([id, label], i) => (
              <li key={id}>
                <a href={`#${id}`} className="text-stone-500 transition hover:text-[var(--lx-ink)]">
                  {i + 1}. {label}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-12 space-y-12">
          <Section id="thu-thap" title="1. Dữ liệu chúng tôi thu thập">
            <p>
              <b>Tài khoản:</b> họ tên, email và mật khẩu (chỉ lưu dạng mã hóa một chiều, không ai đọc được), ảnh đại diện nếu bạn tải lên (cắt
              vuông, đã bỏ thông tin EXIF; hiện công khai cạnh bình luận của bạn, gỡ được bất cứ lúc nào ở trang Tài khoản). Nếu bạn đăng nhập
              bằng Google hoặc Facebook, xem mục 3.
            </p>
            <p>
              <b>Nội dung thiệp cưới</b> do bạn nhập: tên cô dâu chú rể, thông tin gia đình hai họ, ngày giờ và địa điểm tổ chức, câu chuyện,
              ảnh cưới, nhạc tải lên, số tài khoản ngân hàng nhận quà mừng (nếu bạn bật hộp quà). Những thông tin này hiển thị công khai cho bất
              kỳ ai có đường link thiệp.
            </p>
            <p>
              <b>Dữ liệu khách mời</b> khi họ tương tác với thiệp: tên, số điện thoại (không bắt buộc), xác nhận tham dự và số người đi cùng,
              lời chúc trong sổ lưu bút, bài hát yêu cầu. Chỉ chủ thiệp xem được danh sách xác nhận và bài hát yêu cầu; lời chúc hiển thị trên
              thiệp và chủ thiệp có thể ẩn.
            </p>
            <p>
              <b>Creator Studio:</b> thông tin hồ sơ, ảnh và album bạn tải lên (kèm thông số EXIF như máy ảnh, ống kính), bình luận, lượt thích,
              theo dõi, ảnh đã lưu và ảnh khách chọn để chỉnh sửa.
            </p>
            <p>
              <b>Cộng đồng:</b> bài đăng tác phẩm và bàn luận, ảnh kèm bài (chỉ giữ thông số chụp như máy ảnh, ống kính, khẩu độ; vị trí GPS và
              EXIF khác bị xóa khi tải lên), bình luận, lượt thích và báo cáo bạn gửi. Bài đăng hiển thị công khai; bạn tự xóa được bài của mình.
            </p>
            <p>
              <b>Đặt lịch với Studio:</b> khi bạn gửi yêu cầu đặt lịch, tên, số điện thoại, ngày giờ, địa điểm và lời nhắn của bạn được gửi tới
              Studio đó để họ liên hệ xác nhận. Khách khác chỉ thấy ngày trống hoặc đã kín, không thấy thông tin của bạn.
            </p>
            <p>
              <b>Hợp đồng ký online:</b> hợp đồng do Studio lập chứa tên, số điện thoại, email, địa chỉ của khách mà Studio nhập. Khi bạn ký, chúng
              tôi lưu tên ký, hình chữ ký, thời điểm ký và địa chỉ IP để hai bên đối chiếu. Hợp đồng chỉ mở được bằng link riêng Studio gửi bạn, không
              hiển thị công khai. Tiền thanh toán chuyển thẳng vào tài khoản ngân hàng của Studio, chúng tôi không giữ tiền.
            </p>
            <p>
              <b>Studio cưới:</b> một số trang được tổng hợp sẵn từ thông tin kinh doanh công khai (tên, địa chỉ, số điện thoại, liên kết) và ghi
              rõ là chưa có chủ quản lý; chủ cơ sở có thể nhận quản lý hoặc yêu cầu gỡ qua liên hệ bên dưới. Khi bạn gửi yêu cầu nhận quản lý trang,
              họ tên, số điện thoại, liên kết và ảnh chứng minh bạn gửi chỉ đội duyệt xem được, dùng để xác minh và không hiển thị công khai. Nếu bạn đăng ký nhà cung cấp, thông tin trang (tên, địa chỉ, vị trí trên bản đồ, số điện thoại, Zalo, liên kết,
              ảnh) hiển thị công khai sau khi được duyệt; bạn tự sửa hoặc xóa được. Khi bạn bấm “Gần tôi”, trình duyệt hỏi quyền vị trí; tọa độ chỉ
              được làm tròn khoảng 1 km, đặt vào đường dẫn trang để sắp xếp kết quả và tìm gợi ý trên Google Maps, chúng tôi không lưu lại.
            </p>
            <p>
              <b>Thanh toán:</b> mã đơn hàng, gói, số tiền và mã giao dịch ngân hàng để đối chiếu. Bạn chuyển khoản trực tiếp bằng app ngân
              hàng; chúng tôi không nhận và không lưu thông tin thẻ.
            </p>
            <p>
              <b>Dữ liệu kỹ thuật:</b> địa chỉ IP được dùng tạm thời để chống gửi quá nhiều yêu cầu (đăng nhập sai liên tục, spam bình luận) và
              không được lưu vào cơ sở dữ liệu.
            </p>
          </Section>

          <Section id="muc-dich" title="2. Chúng tôi dùng dữ liệu để làm gì">
            <ul>
              <li>Tạo, lưu và hiển thị thiệp cưới, album, trang Studio theo đúng nội dung bạn nhập.</li>
              <li>Cho bạn quản lý khách mời, lời chúc, ảnh và nhạc của đám cưới.</li>
              <li>Xử lý nâng gói và mở khóa ảnh gốc khi bạn thanh toán, hỗ trợ khi có sự cố.</li>
              <li>Giữ an toàn cho dịch vụ: chống đăng nhập trái phép, spam và nội dung vi phạm (ảnh chia sẻ lên bức tường Khoảnh khắc được kiểm duyệt).</li>
            </ul>
            <p>Chúng tôi không dùng dữ liệu của bạn để quảng cáo và không gửi email tiếp thị.</p>
          </Section>

          <Section id="google-facebook" title="3. Đăng nhập bằng Google / Facebook">
            <p>
              Khi bạn chọn “Tiếp tục với Google” hoặc “Tiếp tục với Facebook”, chúng tôi chỉ yêu cầu quyền xem <b>họ tên, địa chỉ email</b> và{" "}
              <b>mã định danh tài khoản</b> của bạn trên nền tảng đó. Chúng tôi dùng chúng để tạo hoặc liên kết tài khoản {SITE_NAME} và đăng
              nhập cho bạn. Chúng tôi không đăng bài, không đọc danh sách bạn bè, tin nhắn hay bất kỳ dữ liệu nào khác, và không lưu mật khẩu
              Google/Facebook của bạn.
            </p>
            <p>
              Bạn có thể gỡ quyền truy cập bất cứ lúc nào trong phần cài đặt bảo mật của tài khoản Google hoặc mục “Ứng dụng và trang web” của
              Facebook. Gỡ quyền không xóa tài khoản {SITE_NAME}; muốn xóa, xem mục 8.
            </p>
          </Section>

          <Section id="cookie" title="4. Cookie">
            <p>Chúng tôi chỉ dùng cookie cần thiết để dịch vụ hoạt động, không dùng cookie quảng cáo hay theo dõi của bên thứ ba:</p>
            <ul>
              <li>
                <code>session</code>: giữ bạn đăng nhập (30 ngày).
              </li>
              <li>
                <code>vid</code>: mã ngẫu nhiên của trình duyệt để ghi nhận lượt thích, lượt xem album/ảnh (mỗi trình duyệt tính một lần mỗi ngày, lưu tối đa 60 ngày), báo cáo ảnh, ảnh khách chọn và quyền tải ảnh gốc đã
                mua, không cần đăng nhập.
              </li>
              <li>
                <code>studio_pin_…</code>: ghi nhớ bạn đã nhập đúng mã PIN của một album.
              </li>
              <li>
                <code>oauth_flow</code>: dùng trong 10 phút khi đăng nhập bằng Google/Facebook để chống giả mạo.
              </li>
            </ul>
            <p>Trình soạn thiệp còn lưu bản nháp trong bộ nhớ trình duyệt của bạn (không gửi đi đâu) để bạn không mất phần đang gõ.</p>
          </Section>

          <Section id="chia-se" title="5. Chia sẻ với bên thứ ba">
            <p>Chúng tôi không bán hay cho thuê dữ liệu. Dữ liệu chỉ đi qua các nhà cung cấp hạ tầng cần thiết để chạy dịch vụ:</p>
            <ul>
              <li>Vercel: máy chủ chạy website.</li>
              <li>Nhà cung cấp cơ sở dữ liệu và lưu trữ tệp đám mây (ảnh, nhạc), đặt tại khu vực Singapore hoặc gần nhất có thể.</li>
              <li>SePay: thông báo giao dịch chuyển khoản để tự động xác nhận thanh toán.</li>
              <li>Google / Facebook: chỉ khi bạn chọn đăng nhập bằng các nền tảng này.</li>
              <li>
                YouTube, Vimeo, Google Drive: video Studio gắn vào album được phát bằng trình phát của các nền tảng này. YouTube dùng chế độ không cookie và chỉ
                tải trình phát khi bạn bấm ▶; khi phát, nền tảng đó nhận địa chỉ IP và thông tin trình duyệt của bạn theo chính sách của họ.
              </li>
              <li>
                Google Drive: khi chủ Studio nhập ảnh từ Drive, máy chủ tải đúng các ảnh được chọn (hoặc ảnh trong thư mục họ chia sẻ công khai) rồi lưu như ảnh tải
                lên. Nút “Chọn từ Google Drive” chỉ xin quyền đọc các file được tick (drive.file); mã truy cập Google chỉ dùng trong lúc nhập, không được lưu lại.
              </li>
              <li>
                Lọc ảnh lỗi của Studio (mờ, trùng, nhắm mắt) chạy ngay trong trình duyệt của chủ Studio: ảnh không được gửi đi đâu. Trình duyệt chỉ tải mô hình
                nhận diện khuôn mặt MediaPipe từ jsDelivr và Google (storage.googleapis.com), các bên này nhận địa chỉ IP như khi tải một tệp bất kỳ.
              </li>
              <li>Google Maps Platform: tọa độ gần đúng hoặc tỉnh/thành bạn chọn ở trang Dịch vụ cưới, để tìm địa điểm và lấy đánh giá.</li>
              <li>
                Nhà cung cấp Trợ lý AI (khi được bật, ví dụ Google Gemini, Groq, OpenRouter): câu bạn gõ ở ô tìm kiếm Studio cưới; nội dung bài blog khi bạn bấm
                các nút Trợ lý AI; bài blog và yêu cầu nhận trang (kể cả ảnh chứng minh) khi admin dùng AI kiểm tra trước khi duyệt. Một số gói AI miễn phí
                có thể dùng dữ liệu gửi đến để cải thiện dịch vụ của họ, nên đừng đưa thông tin nhạy cảm vào các ô này. AI chỉ gợi ý; mọi quyết định duyệt do
                người thật đưa ra.
              </li>
            </ul>
            <p>Chúng tôi chỉ cung cấp dữ liệu cho cơ quan nhà nước khi có yêu cầu hợp lệ theo quy định pháp luật.</p>
          </Section>

          <Section id="luu-tru" title="6. Lưu trữ và bảo mật">
            <p>
              Kết nối tới website luôn được mã hóa (HTTPS). Mật khẩu được băm bằng bcrypt. Kho ảnh không công khai: ảnh của album riêng tư hoặc
              có mã PIN chỉ được trả cho người có quyền xem. Dữ liệu được giữ trong thời gian tài khoản còn hoạt động; ảnh hoặc nhạc bạn xóa trong trang
              quản lý được xóa khỏi kho lưu trữ, và tài khoản được xóa hẳn khi bạn yêu cầu (mục 8).
            </p>
          </Section>

          <Section id="quyen" title="7. Quyền của bạn">
            <p>Theo pháp luật Việt Nam về bảo vệ dữ liệu cá nhân, bạn có quyền:</p>
            <ul>
              <li>Yêu cầu xem và nhận bản sao dữ liệu chúng tôi đang lưu về bạn.</li>
              <li>Sửa thông tin sai (phần lớn bạn tự sửa được trong trang quản lý thiệp).</li>
              <li>Rút lại sự đồng ý và yêu cầu xóa dữ liệu.</li>
            </ul>
            <p>
              Khách mời muốn xóa xác nhận tham dự hoặc lời chúc của mình có thể liên hệ trực tiếp cô dâu chú rể, hoặc gửi yêu cầu cho chúng tôi
              kèm đường link thiệp.
            </p>
          </Section>

          <Section id="xoa-du-lieu" title="8. Yêu cầu xóa dữ liệu">
            <p>Để xóa tài khoản và toàn bộ dữ liệu (kể cả tài khoản tạo bằng Google hoặc Facebook):</p>
            <ol>
              <li>Gửi yêu cầu qua một kênh ở mục 9, ghi rõ “Yêu cầu xóa dữ liệu”.</li>
              <li>Ghi email tài khoản của bạn, hoặc tên Google/Facebook bạn đã dùng để đăng nhập.</li>
              <li>Chúng tôi xác minh bạn là chủ tài khoản, rồi xóa tài khoản, thiệp, ảnh, nhạc, dữ liệu khách mời và Studio trong vòng 30 ngày, và báo lại cho bạn khi hoàn tất.</li>
            </ol>
            <p>
              Riêng thông tin đơn hàng đã thanh toán có thể được giữ lại trong thời hạn pháp luật về kế toán yêu cầu, chỉ để đối chiếu giao
              dịch.
            </p>
          </Section>

          <Section id="lien-he" title="9. Liên hệ">
            <p>Mọi câu hỏi về dữ liệu cá nhân, xin gửi cho chúng tôi qua:</p>
            <Suspense fallback={<p className="text-stone-500">Đang tải thông tin liên hệ…</p>}>
              <Contacts />
            </Suspense>
            <p>
              Khi chính sách thay đổi, chúng tôi cập nhật trang này và ghi ngày ở đầu trang.
            </p>
          </Section>
        </div>
      </main>

      <footer className="site-footer flex justify-center border-t border-[var(--lx-line)] py-10">
        <Logo />
      </footer>
    </div>
  );
}
