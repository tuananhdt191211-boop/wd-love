/* eslint-disable @next/next/no-img-element -- ảnh tĩnh đã nén sẵn trong public/mau */
import { CREATE_HREF } from "@/lib/auth-redirect";
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { HeaderAccount } from "@/components/HeaderAccount";
import { LuxeDevice } from "@/components/site/LuxeDevice";
import { Logo } from "@/components/site/Brand";
import { PLANS, formatVnd } from "@/lib/plans";
import { planFeatures } from "@/lib/plan-features";
import { SITE_NAME } from "@/lib/site";
import { OPENING_LABEL, TEMPLATES, getTemplate, isTemplateId } from "@/templates";
import { display } from "./landing-fonts";
import "./luxe.css";
import "./landing.css";
import "./home.css";

/*
 * Trang giới thiệu cho khách chưa đăng nhập (người đã đăng nhập được proxy đưa sang /trang-chu).
 * Phong cách tạp chí cưới (home.css, lớp hm-*): ảnh thật, chữ có chân, kẻ mảnh, không emoji / biểu tượng.
 * Thứ tự: tạo thiệp (sản phẩm chính) → mẫu thiệp → cách làm → tính năng trong thiệp → các dịch vụ khác
 * → Creator Studio cho nhiếp ảnh gia → bảng giá → hỏi đáp → lời mời cuối.
 */

/** Mẫu chạy ngang ở phần Bộ sưu tập */
const SHOWCASE = ["hong-phan", "xanh-reu", "sen-hong", "den-vang", "hai-quy-trang", "polaroid", "dien-anh", "hy-su", "trang-tinh", "mau-don-tim", "hong-nhung", "lan-trang", "vuon-anh", "hoang-gia"];

/** Mẫu trong khung điện thoại ở phần đầu trang */
const HERO_TEMPLATE = "hong-phan";
/** Mẫu trong điện thoại ở phần Tính năng */
const FEATURE_TEMPLATE = "xanh-reu";

const NAV: [string, string][] = [
  ["/mau-thiep", "Mẫu thiệp"],
  ["#tinh-nang", "Tính năng"],
  ["#dich-vu", "Dịch vụ cưới"],
  ["#creator-studio", "Cho nhiếp ảnh gia"],
  ["#bang-gia", "Bảng giá"],
  ["#hoi-dap", "Hỏi đáp"],
];

const STEPS: [string, string][] = [
  ["Chọn mẫu thiệp", `${TEMPLATES.length} mẫu với màn mở thiệp, màu sắc và hiệu ứng riêng. Đổi mẫu lúc nào cũng được, thông tin đã nhập giữ nguyên.`],
  ["Điền thông tin lễ cưới", "Tên cô dâu chú rể, gia đình hai họ, giờ và địa điểm, ảnh cưới, nhạc nền. Thiệp bên cạnh cập nhật ngay khi bạn gõ."],
  ["Gửi cho khách mời", "Gửi đường link qua Zalo, Facebook hoặc in mã QR lên thiệp giấy. Mỗi khách có thể nhận một thiệp ghi tên riêng."],
];

const FEATURES: [string, string][] = [
  ["Xác nhận tham dự", "Khách trả lời ngay trên thiệp, không cần đăng nhập. Bạn biết chính xác số người để đặt bàn."],
  ["Danh sách khách mời", "Mỗi khách một đường link có tên riêng. Biết ai đã nhận, đã xem và đã trả lời."],
  ["Hộp quà mừng", "Mã VietQR chuyển thẳng vào tài khoản của cô dâu chú rể, không qua trung gian, không thu phí."],
  ["Nhạc nền", "Danh sách phát riêng cho đám cưới, nhạc bắt đầu khi khách mở thiệp. Khách có thể gửi yêu cầu bài hát."],
  ["Lịch âm và nhiều lễ", "Tự tính ngày âm lịch, năm can chi. Lễ vu quy, lễ thành hôn hiển thị đúng cho khách từng bên."],
  ["Album ảnh cưới", "Ảnh cưới hiển thị đẹp trên mọi màn hình điện thoại, kèm sổ lưu bút để khách gửi lời chúc."],
];

const SERVICES: { href: string; img: string; title: string; desc: string }[] = [
  { href: "/dich-vu-cuoi", img: "/mau/bride-lg.webp", title: "Studio cưới", desc: "Tìm studio chụp ảnh, váy cưới và vest gần bạn, kèm đánh giá từ Google Maps." },
  { href: "/khoanh-khac", img: "/mau/roses-lg.webp", title: "Khoảnh khắc cưới", desc: "Ảnh cưới do các cặp đôi chia sẻ, nguồn cảm hứng cho bộ ảnh của bạn." },
  { href: "/cong-dong", img: "/mau/tea-lg.webp", title: "Cộng đồng", desc: "Hỏi kinh nghiệm, xem tác phẩm và kết nối với nhiếp ảnh gia, họa sĩ." },
  { href: "/blog", img: "/mau/rings-lg.webp", title: "Blog cưới", desc: "Kinh nghiệm chuẩn bị đám cưới từ những người đã trải qua." },
];

const STUDIO_POINTS = [
  "Trang portfolio riêng, có thể gắn tên miền của bạn",
  "Album giao ảnh có mã PIN, khách tự chọn ảnh cần chỉnh",
  "Lịch làm việc, khách đặt lịch trực tuyến",
  "Hợp đồng ký online, thanh toán theo từng đợt",
];

const FAQ: [string, string][] = [
  [
    "Thiệp cưới online là gì?",
    "Là thiệp cưới dạng trang web. Bạn gửi một đường link qua Zalo, Facebook hoặc tin nhắn; khách mở trên điện thoại để xem thông tin lễ cưới, chỉ đường, xác nhận tham dự và gửi lời chúc.",
  ],
  [
    "Tạo thiệp có mất phí không?",
    `Tạo và gửi thiệp hoàn toàn miễn phí. Khi cần thêm mẫu Premium, hộp quà mừng, album lớn và slide chiếu tiệc, bạn nâng cấp Premium ${formatVnd(PLANS.PREMIUM.price)} hoặc VIP ${formatVnd(PLANS.VIP.price)} (kèm hỗ trợ chỉnh thiệp 1-1) cho mỗi đám cưới, trả một lần, không gia hạn.`,
  ],
  [
    "Thanh toán thế nào?",
    "Bạn quét mã QR ngân hàng hiện trên trang nâng cấp, mọi app ngân hàng đều quét được và tự điền số tiền, nội dung. Tiền về là thiệp được nâng gói ngay, không cần thẻ tín dụng. Đang ở Premium muốn lên VIP thì chỉ trả phần chênh lệch.",
  ],
  ["Đã gửi thiệp rồi có sửa được không?", "Được. Bạn sửa bao nhiêu lần cũng được, đường link giữ nguyên nên khách luôn thấy thông tin mới nhất."],
  ["Đổi mẫu thiệp có phải nhập lại thông tin không?", "Không. Thông tin được giữ nguyên, bạn chỉ chọn mẫu khác và lưu lại."],
  [
    "Làm sao biết ai sẽ đến dự?",
    "Khách bấm xác nhận ngay trên thiệp, chọn có đến hay không và số người đi cùng. Bạn xem danh sách và tổng số khách trong trang quản lý.",
  ],
  [
    "Tiền mừng qua hộp quà mừng có đi qua trung gian không?",
    `Không. Mã QR là mã chuyển khoản VietQR tới thẳng tài khoản ngân hàng của bạn, ${SITE_NAME} không giữ hay thu phí khoản tiền nào.`,
  ],
];

export default function Home() {
  const openings = Object.values(OPENING_LABEL).length;
  const heroTemplate = getTemplate(HERO_TEMPLATE);
  const featureTemplate = getTemplate(FEATURE_TEMPLATE);

  return (
    <div className="lx-page lp hm flex flex-1 flex-col">
      {/* ================= Header ================= */}
      <header className="lx-header sticky top-0 z-40 h-[64px]">
        <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-6 px-5">
          <Logo />
          <nav className="lx-nav hidden items-center gap-7 text-[13.5px] font-medium lg:flex">
            {NAV.map(([href, label]) => (
              <NavLink key={href} href={href}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="lx-account">
            <HeaderAccount />
          </div>
        </div>
      </header>
      {/* Điện thoại: menu là một hàng chữ cuộn ngang dưới header */}
      <nav className="lx-nav flex gap-6 overflow-x-auto border-b border-[var(--lx-line)] px-5 py-3 text-[13px] font-medium [scrollbar-width:none] lg:hidden">
        {NAV.map(([href, label]) => (
          <NavLink key={href} href={href} className="shrink-0">
            {label}
          </NavLink>
        ))}
      </nav>

      <main className="flex-1">
        {/* ================= Phần đầu: tạo thiệp ================= */}
        <section className="hm-hero relative overflow-hidden">
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-10 sm:pt-14 lg:grid-cols-[1fr_1.05fr] lg:gap-12 lg:pb-28 lg:pt-16">
            <div className="lx-rise relative z-10" style={{ "--d": "0.05s" } as CSSProperties}>
              <p className="hm-label">Thiệp cưới online</p>
              <h1 className={`${display.className} mt-5 text-[2.45rem] font-normal leading-[1.06] tracking-tight sm:text-[4rem] lg:text-[4.75rem]`}>
                Thiệp cưới online,
                <br />
                <em className="hm-grad">trang nhã</em> như thiệp in
              </h1>
              <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-[var(--lx-dim)] sm:text-[17px]">
                Chọn một trong {TEMPLATES.length} mẫu thiệp được thiết kế sẵn, điền thông tin lễ cưới và gửi cho khách qua Zalo, Facebook. Khách mở
                thiệp, xác nhận tham dự và gửi lời chúc ngay trên điện thoại.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href={CREATE_HREF} className="hm-btn hm-btn-primary">
                  Tạo thiệp miễn phí <span aria-hidden>→</span>
                </Link>
                <Link href="/mau-thiep" prefetch={false} className="hm-btn hm-btn-outline">
                  Xem {TEMPLATES.length} mẫu thiệp
                </Link>
              </div>
              <p className="hm-trust mt-7">
                <span>Miễn phí để bắt đầu</span>
                <span>Sửa không giới hạn</span>
                <span className="max-sm:hidden">Không cần thẻ</span>
              </p>
            </div>

            {/* Ảnh cưới lớn, ảnh nhẫn chồng góc, thiệp trong điện thoại và con dấu chữ xoay */}
            <div className="relative mx-auto w-full max-w-[560px] pb-12 pl-10 pr-6 pt-6 sm:pl-20 sm:pr-10" aria-hidden>
              <div className="lx-rise hm-photo hm-shadow aspect-[4/5] w-full" style={{ "--d": "0.15s" } as CSSProperties}>
                <img src="/mau/red-lg.webp" alt="" fetchPriority="high" className="hm-kenburns" />
              </div>
              <div
                className="lx-rise hm-photo hm-shadow absolute right-0 top-0 aspect-square w-[30%] max-w-[170px] border-[5px] border-white"
                style={{ "--d": "0.35s" } as CSSProperties}
              >
                <img src="/mau/rings-sm.webp" alt="" />
              </div>
              <div className="lx-rise absolute bottom-0 left-0 w-[36%] min-w-[124px] max-w-[190px]" style={{ "--d": "0.5s" } as CSSProperties}>
                <div className="hm-float drop-shadow-[0_30px_40px_rgb(28_25_23/0.35)]">
                  <LuxeDevice t={heroTemplate} />
                </div>
              </div>
              <Seal className="lx-rise absolute -right-1 bottom-[18%] w-[26%] min-w-[100px] max-w-[128px] sm:-right-3" />
            </div>
          </div>
        </section>

        {/* ================= Số liệu ================= */}
        <section className="border-y border-[var(--lx-line)] bg-white/70">
          <dl className="mx-auto grid max-w-7xl grid-cols-2 px-5 lg:grid-cols-4">
            {[
              [`${TEMPLATES.length}`, "mẫu thiệp thiết kế sẵn"],
              [`${openings}`, "kiểu mở thiệp"],
              ["1 đường link", "cho mọi khách mời"],
              ["0đ", "để bắt đầu"],
            ].map(([n, l], i) => (
              <div key={l} className={`flex flex-col-reverse py-7 sm:py-9 ${i % 2 ? "pl-5 sm:pl-8" : ""} ${i > 0 ? "lg:border-l lg:border-[var(--lx-line)] lg:pl-8" : ""} ${i < 2 ? "border-b border-[var(--lx-line)] lg:border-b-0" : ""}`}>
                <dt className="mt-1 text-sm text-[var(--lx-dim)]">{l}</dt>
                <dd className={`${display.className} hm-grad text-[2rem] leading-tight sm:text-5xl`}>{n}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ================= Bộ sưu tập mẫu ================= */}
        <section id="mau-thiep" className="hm-blush scroll-mt-20 py-24 sm:py-28">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 md:flex-row md:items-end md:justify-between">
            <Heading label="Bộ sưu tập" title="Mẫu thiệp cho mọi phong cách">
              Hiện đại, cổ điển, châu Âu, thiệp Việt truyền thống. Mỗi mẫu có màn mở thiệp, màu sắc và hiệu ứng riêng.
            </Heading>
            <Link href="/mau-thiep" prefetch={false} className="hm-link shrink-0 self-start md:self-auto">
              Xem tất cả {TEMPLATES.length} mẫu <span aria-hidden>→</span>
            </Link>
          </div>
          <TemplateRow ids={SHOWCASE} />
        </section>

        {/* ================= Ba bước ================= */}
        <section className="border-t border-[var(--lx-line)] py-24 sm:py-28">
          <div className="mx-auto max-w-7xl px-5">
            <Heading label="Cách thực hiện" title="Ba bước để có thiệp cưới" />
            <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map(([title, desc], i) => (
                <li key={title} className="hm-rule lp-reveal pt-6" style={{ "--i": i } as CSSProperties}>
                  <span className={`${display.className} hm-grad text-[4rem] leading-none`}>{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 leading-relaxed text-[var(--lx-dim)]">{desc}</p>
                </li>
              ))}
            </ol>
            <div className="mt-14">
              <Link href={CREATE_HREF} className="hm-btn hm-btn-primary">
                Bắt đầu tạo thiệp
              </Link>
            </div>
          </div>
        </section>

        {/* ================= Tính năng trong thiệp ================= */}
        <section id="tinh-nang" className="scroll-mt-20 border-t border-[var(--lx-line)] py-24 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-14 px-5 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
            <div className="lp-reveal lg:sticky lg:top-24 lg:self-start">
              <div className="relative pb-10 pr-10 sm:pr-16" aria-hidden>
                <div className="hm-photo hm-shadow aspect-[4/5]">
                  <img src="/mau/letter-lg.webp" alt="" loading="lazy" />
                </div>
                <div className="absolute bottom-0 right-0 w-[36%] min-w-[124px] max-w-[180px] drop-shadow-[0_30px_40px_rgb(28_25_23/0.35)]">
                  <LuxeDevice t={featureTemplate} />
                </div>
              </div>
            </div>
            <div>
              <Heading label="Trong mỗi tấm thiệp" title="Mọi điều khách cần, trong một đường link">
                Thiệp không chỉ để xem: khách trả lời, chỉ đường, gửi quà mừng và lời chúc ngay trên điện thoại. Sửa thiệp không giới hạn, đường link
                giữ nguyên.
              </Heading>
              <div className="mt-12 grid gap-x-10 gap-y-9 sm:grid-cols-2">
                {FEATURES.map(([title, desc], i) => (
                  <div key={title} className="hm-rule lp-reveal pt-5" style={{ "--i": i % 2 } as CSSProperties}>
                    <h3 className="text-lg font-semibold">{title}</h3>
                    <p className="mt-2 leading-relaxed text-[var(--lx-dim)]">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ================= Các dịch vụ khác ================= */}
        <section id="dich-vu" className="scroll-mt-20 border-t border-[var(--lx-line)] py-24 sm:py-28">
          <div className="mx-auto max-w-7xl px-5">
            <Heading label="Hơn một tấm thiệp" title="Đồng hành cùng bạn đến ngày cưới">
              Từ lúc tìm studio chụp ảnh đến khi gửi thiệp, mọi thứ bạn cần đều ở một nơi.
            </Heading>
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {SERVICES.map((s, i) => (
                <Link key={s.href} href={s.href} prefetch={false} className="lp-reveal group block" style={{ "--i": i % 4 } as CSSProperties}>
                  <div className="hm-photo hm-tile relative aspect-[3/4]">
                    <img src={s.img} alt="" loading="lazy" />
                    <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                      <h3 className={`${display.className} text-[1.7rem] leading-tight`}>{s.title}</h3>
                      <p className="mt-2 text-[14.5px] leading-relaxed text-white/85">{s.desc}</p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">
                        Tìm hiểu thêm <span aria-hidden className="transition group-hover:translate-x-1">→</span>
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ================= Creator Studio ================= */}
        <section id="creator-studio" className="hm-dark relative scroll-mt-20 overflow-hidden py-24 sm:py-28">
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 lg:grid-cols-2 lg:gap-20">
            <div className="lp-reveal">
              <p className="hm-label">Dành cho nhiếp ảnh gia và họa sĩ</p>
              <h2 className={`${display.className} mt-4 text-[2.4rem] font-normal leading-[1.1] sm:text-5xl`}>Creator Studio</h2>
              <p className="mt-5 max-w-lg text-[16px] leading-relaxed text-white/70">
                Trang portfolio và công cụ làm nghề trong một: giao ảnh cho khách, quản lý lịch chụp, lập hợp đồng và theo dõi thanh toán. Miễn phí
                để bắt đầu.
              </p>
              <ul className="mt-9 max-w-lg">
                {STUDIO_POINTS.map((p) => (
                  <li key={p} className="hm-rule py-4 text-[15px] text-white/90">
                    {p}
                  </li>
                ))}
              </ul>
              <div className="mt-10 flex flex-wrap items-center gap-6">
                <Link href="/quan-ly/studio" prefetch={false} className="hm-btn hm-btn-light">
                  Tạo Studio miễn phí
                </Link>
                <Link href="/kham-pha" prefetch={false} className="hm-link">
                  Xem các Studio <span aria-hidden>→</span>
                </Link>
              </div>
            </div>
            <div className="lp-reveal grid grid-cols-2 gap-4" style={{ "--i": 1 } as CSSProperties} aria-hidden>
              <div className="hm-photo aspect-[3/4] -rotate-2">
                <img src="/mau/groom-lg.webp" alt="" loading="lazy" />
              </div>
              <div className="hm-photo mt-12 aspect-[3/4] rotate-2">
                <img src="/mau/bouquet-lg.webp" alt="" loading="lazy" />
              </div>
            </div>
          </div>
        </section>

        {/* ================= Bảng giá ================= */}
        <section id="bang-gia" className="scroll-mt-20 py-24 sm:py-28">
          <div className="mx-auto max-w-6xl px-5">
            <Heading label="Bảng giá" title="Trả một lần cho mỗi đám cưới" center>
              Không gia hạn, không phí ẩn. Tạo thiệp miễn phí trước, ưng ý rồi mới nâng cấp.
            </Heading>
            <div className="mt-16 grid items-stretch gap-6 md:grid-cols-3">
              {(["FREE", "PREMIUM", "VIP"] as const).map((plan, i) => (
                <PriceCard
                  key={plan}
                  i={i}
                  highlight={plan === "PREMIUM"}
                  name={PLANS[plan].label}
                  price={formatVnd(PLANS[plan].price)}
                  features={planFeatures(plan)}
                  cta={plan === "FREE" ? "Bắt đầu miễn phí" : `Chọn gói ${PLANS[plan].label}`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* ================= Hỏi đáp ================= */}
        <section id="hoi-dap" className="scroll-mt-20 border-t border-[var(--lx-line)] py-24 sm:py-28">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 md:grid-cols-[1fr_1.6fr] md:gap-16">
            <div className="md:sticky md:top-28 md:self-start">
              <Heading label="Hỏi đáp" title="Câu hỏi thường gặp">
                Chưa thấy câu trả lời? Cứ tạo thử một thiệp miễn phí, không cần thẻ thanh toán.
              </Heading>
            </div>
            <div className="border-b border-[var(--lx-line)]">
              {FAQ.map(([q, a]) => (
                <details key={q} className="hm-faq hm-rule group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[17px] font-semibold">
                    {q}
                    <span className="hm-plus shrink-0 text-2xl font-light leading-none text-[var(--hm-accent)]" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="mt-3 max-w-2xl leading-relaxed text-[var(--lx-dim)]">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ================= Lời mời cuối ================= */}
        <section className="px-5 pb-24">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[1.75rem]">
            <img src="/mau/white-lg.webp" alt="" aria-hidden loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-stone-950/85 via-stone-950/60 to-stone-950/20" />
            <div className="relative max-w-2xl px-7 py-20 text-white sm:px-14 sm:py-28">
              <h2 className={`${display.className} text-[2.4rem] font-normal leading-[1.1] sm:text-[3.4rem]`}>Gửi lời mời thật đẹp cho ngày trọng đại</h2>
              <p className="mt-5 max-w-md text-[16px] leading-relaxed text-white/80">Tạo thiệp trong vài phút, miễn phí, không cần thẻ thanh toán.</p>
              <Link href={CREATE_HREF} className="hm-btn hm-btn-light mt-9">
                Tạo thiệp miễn phí
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ================= Footer ================= */}
      <footer className="site-footer border-t border-[var(--lx-line)] bg-white py-16 text-sm text-[var(--lx-dim)]">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs leading-relaxed">Thiệp cưới online và dịch vụ cưới cho các cặp đôi Việt Nam.</p>
          </div>
          <FooterCol
            title="Thiệp cưới"
            links={[
              ["/mau-thiep", "Mẫu thiệp"],
              ["#tinh-nang", "Tính năng"],
              ["#bang-gia", "Bảng giá"],
              [CREATE_HREF, "Tạo thiệp"],
            ]}
          />
          <FooterCol
            title="Khám phá"
            links={[
              ["/dich-vu-cuoi", "Studio cưới"],
              ["/khoanh-khac", "Khoảnh khắc cưới"],
              ["/kham-pha", "Creator Studio"],
              ["/cong-dong", "Cộng đồng"],
              ["/blog", "Blog cưới"],
            ]}
          />
          <FooterCol
            title="Hỗ trợ"
            links={[
              ["#hoi-dap", "Hỏi đáp"],
              ["/dang-nhap", "Đăng nhập"],
              ["/dang-ky", "Đăng ký"],
              ["/chinh-sach-quyen-rieng-tu", "Quyền riêng tư"],
            ]}
          />
        </div>
        <p className="mx-auto mt-14 max-w-7xl border-t border-[var(--lx-line)] px-5 pt-6 text-xs">© {SITE_NAME}</p>
      </footer>
    </div>
  );
}

/* ======================================================================= */

function NavLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return href.startsWith("#") ? (
    <a href={href} className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} prefetch={false} className={className}>
      {children}
    </Link>
  );
}

function Heading({ label, title, center, children }: { label: string; title: string; center?: boolean; children?: ReactNode }) {
  return (
    <div className={`lp-reveal max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      <p className="hm-label">{label}</p>
      <h2 className={`${display.className} mt-4 text-[2.3rem] font-normal leading-[1.1] sm:text-5xl`}>{title}</h2>
      {children && <p className="mt-5 text-[16px] leading-relaxed text-[var(--lx-dim)]">{children}</p>}
    </div>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="font-semibold text-[var(--lx-ink)]">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map(([href, label]) => (
          <li key={href}>
            <NavLink href={href} className="transition hover:text-[var(--lx-ink)]">
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TemplateRow({ ids }: { ids: string[] }) {
  const list = ids.filter(isTemplateId).map(getTemplate);
  return (
    <div className="lp-marquee mt-14 overflow-hidden py-4">
      <div className="lp-track flex" style={{ "--t": "110s" } as CSSProperties}>
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0 gap-6 pr-6 sm:gap-8 sm:pr-8" aria-hidden={copy === 1}>
            {list.map((t) => (
              <li key={t.id} className="w-40 shrink-0 sm:w-52">
                <Link href={`/mau-thiep/${t.id}`} prefetch={false} tabIndex={copy === 1 ? -1 : undefined} className="lx-card">
                  <LuxeDevice t={t}>
                    <span className="lx-peek">Xem thử</span>
                  </LuxeDevice>
                  <p className={`${display.className} lx-card-name mt-3 truncate text-lg`}>{t.name}</p>
                  <p className="truncate text-xs text-[var(--lx-dim)]">{OPENING_LABEL[t.opening]}</p>
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

function PriceCard({
  i,
  name,
  price,
  features,
  highlight,
  cta,
}: {
  i: number;
  name: string;
  price: string;
  features: string[];
  highlight?: boolean;
  cta: string;
}) {
  return (
    <div
      className={`lp-reveal relative flex flex-col rounded-[1.5rem] border p-7 sm:p-8 ${highlight ? "hm-dark hm-price-hi border-transparent max-md:order-first md:-my-4 md:py-12" : "border-[var(--lx-line)] bg-white/70"}`}
      style={{ "--i": i } as CSSProperties}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{name}</h3>
        {highlight && <span className="hm-badge">Được chọn nhiều</span>}
      </div>
      <div className="mt-5 flex items-baseline gap-2">
        <span className={`${display.className} text-5xl lining-nums`}>{price}</span>
        <span className={`text-sm ${highlight ? "text-white/60" : "text-[var(--lx-dim)]"}`}>/ đám cưới</span>
      </div>
      <ul className="hm-rule mt-7 flex-1 space-y-3 pt-7 text-[15px]">
        {features.map((f) => (
          <li key={f} className="hm-dash">
            {f}
          </li>
        ))}
      </ul>
      <Link href={CREATE_HREF} className={`hm-btn mt-9 w-full ${highlight ? "hm-btn-primary hm-btn-glow" : "hm-btn-outline"}`}>
        {cta}
      </Link>
    </div>
  );
}

/** Con dấu tròn: chữ chạy vòng quanh (xoay chậm trên máy có chuột), giữa là số mẫu thiệp */
function Seal({ className }: { className?: string }) {
  const text = "THIỆP CƯỚI ONLINE · TRANG NHÃ · TINH TẾ · ";
  return (
    <div className={`${className} hm-seal`}>
      <svg viewBox="0 0 120 120" className="hm-seal-ring">
        <defs>
          <path id="hm-seal-path" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" />
        </defs>
        <text fontSize="8.6" fontWeight="600" letterSpacing="1.6" fill="currentColor">
          <textPath href="#hm-seal-path">{text}</textPath>
        </text>
      </svg>
      <span className="absolute inset-0 grid place-content-center text-center leading-none">
        <span className={`${display.className} text-[1.55rem] sm:text-[1.9rem]`}>{TEMPLATES.length}</span>
        <span className="mt-1 text-[7.5px] font-semibold uppercase tracking-[0.14em] sm:text-[9px] sm:tracking-[0.18em]">mẫu thiệp</span>
      </span>
    </div>
  );
}
