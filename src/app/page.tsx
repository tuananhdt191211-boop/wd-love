import Link from "next/link";
import { HeaderAccount } from "@/components/HeaderAccount";
import type { ReactNode } from "react";
import { PLANS, formatVnd } from "@/lib/plans";
import { SITE_NAME } from "@/lib/site";
import { TEMPLATES, getTemplate } from "@/templates";
import { TemplateThumb } from "@/templates/TemplateThumb";

/** Mẫu nổi bật ở trang chủ: đủ phong cách và kiểu mở đầu */
const FEATURED = ["hong-phan", "xanh-reu", "sen-hong", "den-vang", "hai-quy-trang", "hoa-dao", "han-kem", "mau-don-tim"];

const FAQ: [string, string][] = [
  [
    "Thiệp cưới online là gì?",
    "Là thiệp cưới dạng trang web. Bạn gửi một đường link qua Zalo, Facebook hoặc tin nhắn; khách mở trên điện thoại để xem thông tin lễ cưới, chỉ đường, xác nhận tham dự và gửi lời chúc.",
  ],
  [
    "Tạo thiệp có mất phí không?",
    `Tạo và gửi thiệp hoàn toàn miễn phí. Khi cần thêm mẫu Premium, hộp quà mừng, album lớn và slide chiếu tiệc, bạn nâng cấp ${formatVnd(PLANS.PREMIUM.price)} cho mỗi đám cưới, trả một lần, không gia hạn.`,
  ],
  [
    "Đã gửi thiệp rồi có sửa được không?",
    "Được. Bạn sửa bao nhiêu lần cũng được, đường link giữ nguyên nên khách luôn thấy thông tin mới nhất.",
  ],
  [
    "Đổi mẫu thiệp có phải nhập lại thông tin không?",
    "Không. Thông tin được giữ nguyên, bạn chỉ chọn mẫu khác và lưu lại.",
  ],
  [
    "Làm sao biết ai sẽ đến dự?",
    "Khách bấm xác nhận ngay trên thiệp, chọn có đến hay không và số người đi cùng. Bạn xem danh sách và tổng số khách trong trang quản lý.",
  ],
  [
    "Ngày âm lịch trên thiệp lấy ở đâu?",
    "Hệ thống tự đổi ngày dương sang âm lịch Việt Nam (có tính tháng nhuận) và ghi kèm năm can chi, bạn không cần tự tra.",
  ],
  [
    "Tiền mừng qua hộp quà mừng có đi qua trung gian không?",
    `Không. Mã QR là mã chuyển khoản VietQR tới thẳng tài khoản ngân hàng của bạn, ${SITE_NAME} không giữ hay thu phí khoản tiền nào.`,
  ],
];

export default function Home() {
  const free = PLANS.FREE;
  const premium = PLANS.PREMIUM;

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b border-stone-200/60 bg-[#fdfaf7]/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-xl font-bold text-brand">
            {SITE_NAME}
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold text-stone-600 md:flex">
            <a href="#mau-thiep" className="hover:text-stone-900">
              Mẫu thiệp
            </a>
            <Link href="/khoanh-khac" className="hover:text-stone-900">
              Khoảnh khắc
            </Link>
            <a href="#tinh-nang" className="hover:text-stone-900">
              Tính năng
            </a>
            <a href="#bang-gia" className="hover:text-stone-900">
              Bảng giá
            </a>
            <a href="#hoi-dap" className="hover:text-stone-900">
              Hỏi đáp
            </a>
          </nav>
          <HeaderAccount />
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 md:grid-cols-[1.1fr_1fr] md:py-24">
          <div>
            <p className="inline-block rounded-full bg-brand/10 px-4 py-1.5 text-sm font-semibold text-brand">
              Tạo miễn phí · Ưng ý mới nâng cấp
            </p>
            <h1 className="mt-6 text-4xl font-bold leading-tight text-stone-900 sm:text-5xl">
              Thiệp cưới online
              <br />
              <span className="text-brand">gửi một link, mời cả trăm khách</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-stone-600">
              Chọn mẫu, điền thông tin, gửi qua Zalo hay Facebook. Khách xác nhận tham dự, gửi lời chúc và mừng cưới
              ngay trên thiệp.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/dang-ky" className="btn-primary px-8 py-3">
                Tạo thiệp ngay
              </Link>
              <a href="#mau-thiep" className="btn-secondary px-8 py-3">
                Xem mẫu thiệp
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-stone-600">
              <li>✓ Không cần cài app</li>
              <li>✓ Sửa không giới hạn</li>
              <li>✓ Nhạc nền & hiệu ứng động</li>
              <li>✓ Tự tính ngày âm lịch</li>
            </ul>
          </div>
          <PhoneMockup />
        </section>

        {/* Mẫu thiệp */}
        <section id="mau-thiep" className="scroll-mt-20 bg-white py-20">
          <div className="mx-auto max-w-6xl px-6">
            <SectionHeading
              eyebrow="Mẫu thiệp"
              title="Chọn phong cách của hai bạn"
              desc="Bấm vào mẫu để xem thiệp mẫu đầy đủ như khách sẽ thấy."
            />
            <div className="mt-12 grid grid-cols-2 gap-5 md:grid-cols-4">
              {FEATURED.map(getTemplate).map((t) => (
                <Link
                  key={t.id}
                  href={`/mau-thiep/${t.id}`}
                  className="group overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <TemplateThumb template={t} />
                  <div className="flex items-center justify-between p-3">
                    <div>
                      <div className="text-sm font-semibold">{t.name}</div>
                      <div className="text-xs text-stone-500">{t.premium ? "Premium" : "Miễn phí"}</div>
                    </div>
                    <span className="text-xs font-semibold text-brand opacity-0 transition group-hover:opacity-100">
                      Xem →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
            <div className="mt-10 text-center">
              <Link href="/mau-thiep" className="btn-secondary">
                Xem tất cả {TEMPLATES.length} mẫu →
              </Link>
            </div>
          </div>
        </section>

        {/* 3 bước */}
        <section className="mx-auto max-w-6xl px-6 py-20">
          <SectionHeading eyebrow="Đơn giản" title="Có thiệp cưới trong 3 bước" />
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              ["Chọn mẫu", "Chọn mẫu thiệp hợp phong cách. Đổi mẫu lúc nào cũng được."],
              ["Điền thông tin", "Tên cô dâu chú rể, gia đình hai bên, giờ, địa điểm, lịch trình."],
              ["Gửi thiệp", "Gửi link qua Zalo, Facebook, tin nhắn hoặc in mã QR lên thiệp giấy."],
            ].map(([title, desc], i) => (
              <li key={title} className="card relative pt-10">
                <span className="absolute -top-5 left-6 flex h-10 w-10 items-center justify-center rounded-full bg-brand text-lg font-bold text-white">
                  {i + 1}
                </span>
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-stone-600">{desc}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 text-center">
            <Link href="/dang-ky" className="btn-primary px-8 py-3">
              Bắt đầu tạo thiệp
            </Link>
          </div>
        </section>

        {/* Tính năng */}
        <section id="tinh-nang" className="scroll-mt-20 space-y-20 bg-white py-20">
          <Feature
            eyebrow="Xác nhận tham dự"
            title="Biết trước ai sẽ đến, đặt bàn không lo thừa thiếu"
            points={[
              "Khách bấm xác nhận ngay trên thiệp, không cần đăng nhập",
              "Biết số người đi cùng của từng khách",
              "Tổng hợp tự động: bao nhiêu phản hồi, tổng bao nhiêu khách",
            ]}
            visual={<RsvpMock />}
          />
          <Feature
            reverse
            eyebrow="Link mời riêng"
            title="Mỗi khách một lời mời có tên"
            points={[
              'Bìa thiệp ghi "Thân mời Anh Nam và gia đình"',
              "Tên khách được điền sẵn khi xác nhận tham dự",
              "Kèm mã QR để in lên thiệp giấy",
            ]}
            visual={<EnvelopeMock />}
          />
          <Feature
            eyebrow="Hộp quà mừng"
            title="Mừng cưới bằng mã QR, tiền về thẳng tài khoản"
            points={[
              "Mã VietQR quét được bằng mọi app ngân hàng",
              "Tài khoản riêng cho cô dâu và chú rể",
              "Không qua trung gian, không mất phí",
            ]}
            visual={<GiftMock />}
          />
          <Feature
            reverse
            eyebrow="Đậm chất Việt"
            title="Ngày âm lịch, gia đình hai họ, lịch trình"
            points={[
              "Tự đổi sang ngày âm lịch, có năm can chi",
              "Thông tin nhà trai, nhà gái theo đúng thông lệ",
              "Lịch trình ngày cưới, đếm ngược, thêm vào Google Calendar",
              "Sổ lưu bút cho khách gửi lời chúc",
            ]}
            visual={<LunarMock />}
          />
        </section>

        {/* Bảng giá */}
        <section id="bang-gia" className="scroll-mt-20 py-20">
          <div className="mx-auto max-w-4xl px-6">
            <SectionHeading
              eyebrow="Bảng giá"
              title="Trả một lần cho mỗi đám cưới"
              desc="Không gia hạn, không phí ẩn. Tạo thiệp miễn phí trước, ưng ý rồi mới nâng cấp."
            />
            <div className="mt-12 grid gap-6 sm:grid-cols-2">
              <PriceCard
                name={free.label}
                price="0đ"
                features={[
                  `${TEMPLATES.filter((t) => !t.premium).length} mẫu thiệp cơ bản`,
                  "Xác nhận tham dự & sổ lưu bút",
                  "Link mời riêng + mã QR",
                  `Trạm phát nhạc: ${free.maxTracks} bài + khách yêu cầu bài hát`,
                  `Album tối đa ${free.maxPhotos} ảnh`,
                  `Có dòng "Tạo bởi ${SITE_NAME}"`,
                ]}
              />
              <PriceCard
                highlight
                name={premium.label}
                price={formatVnd(premium.price)}
                features={[
                  "Tất cả mẫu: Điện ảnh, Tạp chí, Hoa hồng…",
                  "Hộp quà mừng với mã QR ngân hàng",
                  `Album tối đa ${premium.maxPhotos} ảnh`,
                  `Danh sách phát tới ${premium.maxTracks} bài`,
                  "Slide chiếu tại tiệc cưới",
                  "Không có dòng thương hiệu",
                ]}
              />
            </div>
          </div>
        </section>

        {/* Hỏi đáp */}
        <section id="hoi-dap" className="scroll-mt-20 bg-white py-20">
          <div className="mx-auto max-w-3xl px-6">
            <SectionHeading eyebrow="Hỏi đáp" title="Câu hỏi thường gặp" />
            <div className="mt-10 divide-y divide-stone-200 rounded-2xl border border-stone-200">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group px-6 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                    {q}
                    <span className="text-brand transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-stone-600">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Kêu gọi cuối */}
        <section className="bg-brand py-16 text-center text-white">
          <h2 className="text-3xl font-bold">Sẵn sàng gửi thiệp cưới?</h2>
          <p className="mt-3 opacity-90">Tạo miễn phí trong vài phút, không cần thẻ thanh toán.</p>
          <Link
            href="/dang-ky"
            className="mt-8 inline-block rounded-full bg-white px-8 py-3 font-semibold text-brand transition hover:bg-stone-100"
          >
            Tạo thiệp ngay
          </Link>
        </section>
      </main>

      <footer className="border-t border-stone-200 py-12 text-sm text-stone-600">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 sm:grid-cols-3">
          <div>
            <p className="text-lg font-bold text-brand">{SITE_NAME}</p>
            <p className="mt-2">Thiệp cưới online, album ảnh cưới và slide chiếu tiệc cưới.</p>
          </div>
          <div>
            <p className="font-semibold text-stone-900">Sản phẩm</p>
            <ul className="mt-3 space-y-2">
              <li>
                <a href="#mau-thiep">Mẫu thiệp</a>
              </li>
              <li>
                <Link href="/khoanh-khac">Khoảnh khắc cưới</Link>
              </li>
              <li>
                <a href="#bang-gia">Bảng giá</a>
              </li>
              <li>
                <a href="#hoi-dap">Hỏi đáp</a>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-stone-900">Tài khoản</p>
            <ul className="mt-3 space-y-2">
              <li>
                <Link href="/dang-ky">Đăng ký</Link>
              </li>
              <li>
                <Link href="/dang-nhap">Đăng nhập</Link>
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-10 text-center text-stone-400">© {SITE_NAME}</p>
      </footer>
    </div>
  );
}

function SectionHeading({ eyebrow, title, desc }: { eyebrow: string; title: string; desc?: string }) {
  return (
    <div className="text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-brand">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-bold sm:text-4xl">{title}</h2>
      {desc && <p className="mx-auto mt-3 max-w-xl text-stone-600">{desc}</p>}
    </div>
  );
}

function Feature(props: { eyebrow: string; title: string; points: string[]; visual: ReactNode; reverse?: boolean }) {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 md:grid-cols-2">
      <div className={props.reverse ? "md:order-2" : ""}>
        <p className="text-sm font-semibold uppercase tracking-widest text-brand">{props.eyebrow}</p>
        <h3 className="mt-2 text-2xl font-bold sm:text-3xl">{props.title}</h3>
        <ul className="mt-6 space-y-3 text-stone-700">
          {props.points.map((p) => (
            <li key={p} className="flex gap-3">
              <span className="text-brand">✓</span>
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex justify-center">{props.visual}</div>
    </div>
  );
}

function MockCard({ children }: { children: ReactNode }) {
  return <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-[#fdfaf7] p-6 shadow-lg">{children}</div>;
}

function PhoneMockup() {
  const t = getTemplate("song-hy");
  return (
    <div className="flex justify-center">
      <div className="relative w-64 rounded-[2.5rem] border-[10px] border-stone-900 bg-stone-900 shadow-2xl">
        <div className="absolute left-1/2 top-0 z-10 h-5 w-24 -translate-x-1/2 rounded-b-xl bg-stone-900" />
        <div
          className="flex aspect-[9/19] flex-col items-center justify-center gap-4 overflow-hidden rounded-[1.8rem] px-5 text-center"
          style={{ background: t.colors.accent, color: t.colors.surface }}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-current text-2xl">
            囍
          </span>
          <span className="text-[10px] uppercase tracking-[0.3em] opacity-80">Thiệp mời cưới</span>
          <span className={`${t.nameFont} text-3xl leading-snug`}>
            Minh Khang
            <br />&amp;
            <br />
            Thu Hà
          </span>
          <span className="text-xs tracking-widest">20 . 12 . 2027</span>
          <span className="mt-4 text-[10px] opacity-80">Thân mời</span>
          <span className={`${t.nameFont} -mt-3 text-xl`}>Anh Nam</span>
          <span className="mt-2 rounded-full border border-current px-5 py-1.5 text-xs">Mở thiệp</span>
        </div>
      </div>
    </div>
  );
}

function RsvpMock() {
  return (
    <MockCard>
      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          ["86", "phản hồi"],
          ["142", "khách đến"],
          ["9", "vắng"],
        ].map(([n, l]) => (
          <div key={l} className="rounded-xl bg-white p-3 shadow-sm">
            <div className="text-2xl font-bold text-brand">{n}</div>
            <div className="text-xs text-stone-500">{l}</div>
          </div>
        ))}
      </div>
      <ul className="mt-4 space-y-2 text-sm">
        {[
          ["Gia đình chú Tư", "Sẽ tham dự · 4 người"],
          ["Lớp 12A1", "Sẽ tham dự · 12 người"],
          ["Chị Hạnh", "Chưa chắc"],
        ].map(([n, s]) => (
          <li key={n} className="flex justify-between rounded-lg bg-white px-3 py-2">
            <span className="font-medium">{n}</span>
            <span className="text-stone-500">{s}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-center text-xs text-stone-400">Minh họa</p>
    </MockCard>
  );
}

function EnvelopeMock() {
  return (
    <MockCard>
      <div className="rounded-xl bg-brand p-6 text-center text-white">
        <p className="text-xs uppercase tracking-[0.3em] opacity-80">Thân mời</p>
        <p className="mt-2 text-2xl font-semibold">Anh Nam và gia đình</p>
      </div>
      <code className="mt-4 block break-all rounded-lg bg-white px-3 py-2 text-xs text-stone-600">
        …/thiep/khang-va-ha?khach=Anh Nam và gia đình
      </code>
    </MockCard>
  );
}

function GiftMock() {
  return (
    <MockCard>
      <p className="text-center font-semibold">🎁 Hộp quà mừng</p>
      <div className="mt-4 grid grid-cols-2 gap-3 text-center text-xs">
        {["Chú rể", "Cô dâu"].map((s) => (
          <div key={s} className="rounded-xl bg-white p-3 shadow-sm">
            <div
              className="mx-auto aspect-square w-20 rounded bg-[repeating-conic-gradient(#292524_0_25%,#fff_0_50%)] bg-[length:10px_10px] opacity-80"
              aria-hidden
            />
            <p className="mt-2 font-semibold">{s}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-stone-400">Minh họa</p>
    </MockCard>
  );
}

function LunarMock() {
  return (
    <MockCard>
      <div className="text-center">
        <p className="text-sm uppercase tracking-widest text-stone-500">Vào lúc</p>
        <p className="text-4xl font-semibold text-brand">18:00</p>
        <p>Thứ Hai, 20/12/2027</p>
        <p className="text-sm italic text-stone-500">(Tức ngày 23 tháng 11 năm Đinh Mùi)</p>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-center text-sm">
        <div className="rounded-lg bg-white p-3">
          <p className="font-semibold text-brand">Nhà trai</p>
          <p>Ông Nguyễn Văn An</p>
        </div>
        <div className="rounded-lg bg-white p-3">
          <p className="font-semibold text-brand">Nhà gái</p>
          <p>Ông Lê Văn Cường</p>
        </div>
      </div>
    </MockCard>
  );
}

function PriceCard({
  name,
  price,
  features,
  highlight,
}: {
  name: string;
  price: string;
  features: string[];
  highlight?: boolean;
}) {
  return (
    <div className={`card flex flex-col ${highlight ? "border-brand ring-2 ring-brand/30" : ""}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">{name}</h3>
        {highlight && (
          <span className="rounded-full bg-brand px-3 py-0.5 text-xs font-semibold text-white">Phổ biến</span>
        )}
      </div>
      <div className="mt-2 text-4xl font-bold">
        {price}
        <span className="text-base font-normal text-stone-500"> / đám cưới</span>
      </div>
      <ul className="mt-6 flex-1 space-y-2 text-sm text-stone-700">
        {features.map((f) => (
          <li key={f}>✓ {f}</li>
        ))}
      </ul>
      <Link href="/dang-ky" className={`mt-8 ${highlight ? "btn-primary" : "btn-secondary"}`}>
        {highlight ? "Bắt đầu, nâng cấp khi cần" : "Dùng miễn phí"}
      </Link>
    </div>
  );
}
