/* eslint-disable @next/next/no-img-element -- ảnh tĩnh đã nén sẵn trong public/hoa và public/mau */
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
import { display, script } from "./landing-fonts";
import "./luxe.css";
import "./landing.css";

/** Hai hàng mẫu chạy ngang: đủ phong cách và kiểu mở đầu */
const ROW_A = ["hong-phan", "xanh-reu", "sen-hong", "den-vang", "hai-quy-trang", "hoa-dao", "han-kem", "mau-don-tim", "hong-nhung", "lan-trang", "huong-duong", "tim-do"];
const ROW_B = ["polaroid", "dien-anh", "hy-su", "trang-tinh", "dao-xanh", "neon-party", "vuon-anh", "thu-tay", "hong-xanh", "ruou-vang", "bong-bay", "hoang-gia"];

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
  [
    "Đã gửi thiệp rồi có sửa được không?",
    "Được. Bạn sửa bao nhiêu lần cũng được, đường link giữ nguyên nên khách luôn thấy thông tin mới nhất.",
  ],
  ["Đổi mẫu thiệp có phải nhập lại thông tin không?", "Không. Thông tin được giữ nguyên, bạn chỉ chọn mẫu khác và lưu lại."],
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

/** Bụi vàng bay lên (vị trí cố định để HTML tĩnh giống nhau mỗi lần render) */
const DUST = [
  [5, 3, 14, 0],
  [14, 2, 18, 5],
  [23, 4, 16, 9],
  [36, 2, 20, 3],
  [47, 3, 15, 12],
  [58, 2, 19, 7],
  [66, 4, 17, 1],
  [77, 2, 21, 10],
  [86, 3, 16, 4],
  [94, 2, 18, 13],
].map(([x, s, t, d]) => ({ "--x": `${x}%`, "--s": `${s}px`, "--t": `${t}s`, "--d": `-${d}s` }) as CSSProperties);

/** Header trang chủ: trong suốt trên phần đầu, kính mờ tối khi cuộn */
const NAV: [string, string][] = [
  ["/mau-thiep", "Mẫu thiệp"],
  ["#tinh-nang", "Tính năng"],
  ["/khoanh-khac", "Khoảnh khắc"],
  ["/kham-pha", "Khám phá"],
  ["#bang-gia", "Bảng giá"],
  ["#hoi-dap", "Hỏi đáp"],
];

export default function Home() {
  const openings = Object.values(OPENING_LABEL);
  const freeCount = TEMPLATES.filter((t) => !t.premium).length;

  return (
    <div className="lx-page lp flex flex-1 flex-col">
      {/* ================= Header ================= */}
      <header className="lx-header sticky top-0 z-40 h-[64px]">
        <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-6 px-5">
          <Logo />
          <nav className="lx-nav hidden items-center gap-7 text-[13px] font-medium tracking-wide lg:flex">
            {NAV.map(([href, label]) =>
              href.startsWith("#") ? (
                <a key={href} href={href}>
                  {label}
                </a>
              ) : (
                <Link key={href} href={href} prefetch={false}>
                  {label}
                </Link>
              ),
            )}
          </nav>
          <div className="lx-account">
            <HeaderAccount />
          </div>
        </div>
      </header>
      {/* Điện thoại: menu là một hàng chữ cuộn ngang dưới header */}
      <nav className="lx-nav flex gap-6 overflow-x-auto border-b border-[var(--lx-line)] px-5 py-3 text-[12px] font-medium tracking-wide [scrollbar-width:none] lg:hidden">
        {NAV.map(([href, label]) => (
          <a key={href} href={href} className="shrink-0">
            {label}
          </a>
        ))}
      </nav>

      <main className="flex-1">
        {/* ================= Hero ================= */}
        <section className="relative overflow-hidden">
          {/* Bụi vàng lơ lửng bay lên */}
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {DUST.map((style, i) => (
              <span key={i} className="lx-dust" style={style} />
            ))}
          </div>

          <div className="relative mx-auto grid max-w-7xl items-center gap-4 px-5 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-28 lg:pt-20">
            <div className="text-center lg:text-left">
              <p className="lx-eyebrow lx-rise" style={{ "--d": "0.05s" } as CSSProperties}>
                Thiệp cưới online
              </p>
              <h1
                className={`${display.className} lx-rise mt-6 text-[2.8rem] font-normal leading-[1.04] tracking-tight sm:text-6xl lg:text-[4.6rem]`}
                style={{ "--d": "0.15s" } as CSSProperties}
              >
                Lời mời cưới
                <br />
                <em className="lx-gold-text pr-2 font-normal">đáng nhớ nhất</em>
              </h1>
              <p className="lx-rise mx-auto mt-6 max-w-lg text-[15px] leading-relaxed text-[var(--lx-dim)] sm:text-base lg:mx-0" style={{ "--d": "0.3s" } as CSSProperties}>
                Khách mở phong bì niêm sáp, nghe nhạc của hai bạn, xem album, xác nhận tham dự và gửi quà mừng, tất cả trong một đường
                link gửi qua Zalo hay Facebook.
              </p>
              <div className="lx-rise mt-9 flex flex-wrap justify-center gap-3 lg:justify-start" style={{ "--d": "0.45s" } as CSSProperties}>
                <Link href={CREATE_HREF} className="lx-btn lx-btn-gold">
                  Tạo thiệp miễn phí <span aria-hidden>→</span>
                </Link>
                <Link href="/mau-thiep" prefetch={false} className="lx-btn lx-btn-ghost">
                  Xem {TEMPLATES.length} mẫu
                </Link>
              </div>
              <dl className="lx-rise mt-10 grid grid-cols-3 gap-4 border-t border-[var(--lx-line)] pt-6 text-left sm:mt-12" style={{ "--d": "0.6s" } as CSSProperties}>
                {[
                  [`${TEMPLATES.length}`, "Mẫu thiệp"],
                  [`${openings.length}`, "Màn mở đầu"],
                  ["0đ", "Để bắt đầu"],
                ].map(([n, l]) => (
                  <div key={l} className="flex flex-col-reverse">
                    <dt className="mt-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--lx-dim)]">{l}</dt>
                    <dd className={`${display.className} text-3xl text-[var(--lx-gold-hi)] sm:text-4xl`}>{n}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <HeroVisual />
          </div>
        </section>

        {/* ================= Dải kiểu mở đầu ================= */}
        <div className="relative border-y border-[var(--lx-line)] bg-white/70 py-5" aria-label="Các kiểu mở đầu thiệp">
          <div className="lp-marquee overflow-hidden">
            <div className="lp-track flex" style={{ "--t": "60s" } as CSSProperties}>
              {[0, 1].map((copy) => (
                <ul key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
                  {openings.map((o) => (
                    <li key={o} className={`${display.className} flex items-center whitespace-nowrap px-6 text-xl italic text-[var(--lx-ink)] sm:text-2xl`}>
                      {o}
                      <span className="ml-12 text-xs not-italic text-[var(--lx-gold)]">✦</span>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>

        {/* ================= Mẫu thiệp ================= */}
        <section id="mau-thiep" className="scroll-mt-20 pb-24 pt-24 sm:pt-28">
          <div className="mx-auto max-w-7xl px-5">
            <SectionHeading
              eyebrow="Bộ sưu tập"
              title={
                <>
                  Chọn <em className="lx-gold-text pr-1">phong cách</em> của hai bạn
                </>
              }
              desc={`Hoa tươi, châu Âu, tạp chí Hàn, vé máy bay, thiệp Việt… ${freeCount} mẫu miễn phí, mỗi mẫu một màn mở đầu và hiệu ứng riêng.`}
            />
          </div>
          <div className="mt-14 space-y-8">
            <TemplateRow ids={ROW_A} duration="90s" />
            <TemplateRow ids={ROW_B} duration="105s" reverse />
          </div>
          <div className="mt-14 text-center">
            <Link href="/mau-thiep" prefetch={false} className="lx-btn lx-btn-gold">
              Xem tất cả {TEMPLATES.length} mẫu <span aria-hidden>→</span>
            </Link>
          </div>
        </section>

        {/* ================= 3 bước ================= */}
        <section className="relative overflow-hidden border-t border-[var(--lx-line)] py-24">
          <img src="/hoa/rose-cream.webp" alt="" aria-hidden className="lp-parallax pointer-events-none absolute -right-12 bottom-6 w-36 rotate-12 opacity-70 md:w-52" />
          <div className="relative mx-auto max-w-6xl px-5">
            <SectionHeading eyebrow="Đơn giản" title="Có thiệp cưới chỉ trong 3 bước" />
            <div className="relative mt-16">
              <div className="lp-draw-line absolute left-[16%] right-[16%] top-10 hidden h-px bg-gradient-to-r from-transparent via-[var(--lx-gold)] to-transparent md:block" aria-hidden />
              <ol className="grid gap-12 md:grid-cols-3 md:gap-8">
                {[
                  ["Chọn mẫu", `${TEMPLATES.length} mẫu, đổi mẫu lúc nào cũng được mà không mất thông tin.`, <PaletteIcon key="i" />],
                  ["Điền thông tin", "Tên cô dâu chú rể, gia đình hai họ, giờ, địa điểm. Xem trước trực tiếp khi gõ.", <PenIcon key="i" />],
                  ["Gửi thiệp", "Gửi link qua Zalo, Facebook, tin nhắn hoặc in mã QR lên thiệp giấy.", <SendIcon key="i" />],
                ].map(([title, desc, icon], i) => (
                  <li key={i} className="lp-reveal relative text-center" style={{ "--i": i } as CSSProperties}>
                    <div className="lx-step relative mx-auto flex h-20 w-20 items-center justify-center rounded-full text-[var(--lx-gold-hi)]">
                      {icon}
                      <span className={`${display.className} absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--lx-gold)] text-sm text-white`}>
                        {i + 1}
                      </span>
                    </div>
                    <h3 className={`${display.className} mt-6 text-2xl`}>{title}</h3>
                    <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-[var(--lx-dim)]">{desc}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ================= Tính năng (bento) ================= */}
        <section id="tinh-nang" className="scroll-mt-20 border-t border-[var(--lx-line)] py-24">
          <div className="mx-auto max-w-6xl px-5">
            <SectionHeading
              eyebrow="Tính năng"
              title={
                <>
                  Mọi thứ cho ngày vui, <em className="lx-gold-text pr-1">trong một đường link</em>
                </>
              }
            />
            <div className="mt-14 grid gap-5 md:grid-cols-3">
              <Tile
                i={0}
                className="md:col-span-2"
                eyebrow="Xác nhận tham dự"
                title="Biết trước ai sẽ đến, đặt bàn không lo thừa thiếu"
                desc="Khách bấm xác nhận ngay trên thiệp, không cần đăng nhập. Số khách được cộng dồn tự động."
              >
                <RsvpVisual />
              </Tile>
              <Tile i={1} eyebrow="Lời mời có tên" title="Mỗi khách một thiệp riêng" desc="Bìa thiệp ghi tên khách, kèm mã QR để in lên thiệp giấy.">
                <InviteVisual />
              </Tile>
              <Tile i={0} eyebrow="Hộp quà mừng" title="Mừng cưới bằng mã QR" desc="VietQR chuyển thẳng vào tài khoản của bạn, không qua trung gian.">
                <GiftVisual />
              </Tile>
              <Tile i={1} eyebrow="Trạm phát nhạc" title="Nhạc nền & khách yêu cầu bài" desc="Danh sách phát riêng, nhạc bật ngay khi khách mở phong bì.">
                <MusicVisual />
              </Tile>
              <Tile i={2} eyebrow="Đậm chất Việt" title="Tự tính ngày âm lịch" desc="Có tháng nhuận và năm can chi, kèm gia đình hai họ, lịch trình.">
                <LunarVisual />
              </Tile>
              <Tile i={0} eyebrow="Album ảnh" title="Album cưới & khoảnh khắc" desc="Ảnh tự xoay, nén nhẹ, chia sẻ lên bức tường khoảnh khắc.">
                <AlbumVisual />
              </Tile>
              <Tile
                i={1}
                className="md:col-span-2"
                eyebrow="Xem trước trực tiếp"
                title="Gõ tới đâu, thiệp đổi tới đó"
                desc="Soạn thiệp theo từng bước, khung điện thoại bên cạnh cập nhật ngay. Sửa không giới hạn, link giữ nguyên."
              >
                <EditorVisual />
              </Tile>
            </div>
          </div>
        </section>

        {/* ================= Bảng giá ================= */}
        <section id="bang-gia" className="scroll-mt-20 border-t border-[var(--lx-line)] py-24">
          <div className="mx-auto max-w-6xl px-5">
            <SectionHeading
              eyebrow="Bảng giá"
              title="Trả một lần cho mỗi đám cưới"
              desc="Không gia hạn, không phí ẩn. Tạo thiệp miễn phí trước, ưng ý rồi mới nâng cấp."
            />
            <div className="mt-16 grid items-stretch gap-6 md:grid-cols-3">
              {(["FREE", "PREMIUM", "VIP"] as const).map((plan, i) => (
                <PriceCard
                  key={plan}
                  i={i}
                  highlight={plan === "PREMIUM"}
                  name={PLANS[plan].label}
                  price={formatVnd(PLANS[plan].price)}
                  features={planFeatures(plan)}
                  cta={plan === "FREE" ? "Dùng miễn phí" : `Chọn ${PLANS[plan].label}`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* ================= Hỏi đáp ================= */}
        <section id="hoi-dap" className="scroll-mt-20 border-t border-[var(--lx-line)] py-24">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 md:grid-cols-[1fr_1.6fr]">
            <div className="text-center md:sticky md:top-28 md:self-start md:text-left">
              <p className="lx-eyebrow">Hỏi đáp</p>
              <h2 className={`${display.className} mt-4 text-4xl leading-tight sm:text-5xl`}>
                Câu hỏi
                <br />
                <em className="lx-gold-text pr-1">thường gặp</em>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[var(--lx-dim)]">Chưa thấy câu trả lời? Cứ tạo thử một thiệp miễn phí, không cần thẻ thanh toán.</p>
            </div>
            <div className="lp-faq space-y-3">
              {FAQ.map(([q, a], i) => (
                <details key={q} className="lx-faq lp-reveal group rounded-2xl px-5 py-4 sm:px-6" style={{ "--i": i % 3 } as CSSProperties}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                    {q}
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--lx-line)] text-lg text-[var(--lx-gold)] transition duration-300 group-open:rotate-45 group-open:border-[var(--lx-gold)]">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--lx-dim)]">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ================= Kêu gọi cuối ================= */}
        <section className="relative overflow-hidden border-t border-[var(--lx-line)] py-28 text-center">
          <div className="lx-cta-glow pointer-events-none absolute inset-0" aria-hidden />
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {DUST.map((style, i) => (
              <span key={i} className="lx-dust" style={style} />
            ))}
          </div>
          <img src="/hoa/rose-cream.webp" alt="" aria-hidden className="lp-flower pointer-events-none absolute -left-10 -top-8 w-40 opacity-90 md:w-60" />
          <img
            src="/hoa/anemone-white.webp"
            alt=""
            aria-hidden
            className="lp-flower pointer-events-none absolute -bottom-8 -right-8 w-36 opacity-90 md:w-52"
            style={{ "--d": "0.5s" } as CSSProperties}
          />
          <div className="lp-reveal relative mx-auto max-w-2xl px-5">
            <p className="lx-eyebrow">Ngày vui đã gần</p>
            <h2 className={`${display.className} mt-5 text-4xl leading-tight sm:text-6xl`}>
              Gửi lời mời
              <br />
              <em className="lx-gold-text pr-1">thật đẹp</em> ngay hôm nay
            </h2>
            <p className="mt-5 text-[var(--lx-dim)]">Tạo miễn phí trong vài phút, không cần thẻ thanh toán.</p>
            <Link href={CREATE_HREF} className="lx-btn lx-btn-gold mt-10">
              Tạo thiệp ngay <span aria-hidden>→</span>
            </Link>
          </div>
        </section>
      </main>

      {/* ================= Footer ================= */}
      <footer className="site-footer border-t border-[var(--lx-line)] bg-white/80 py-14 text-sm text-[var(--lx-dim)]">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs leading-relaxed">Thiệp cưới online, album ảnh cưới và slide chiếu tiệc cưới.</p>
          </div>
          <FooterCol
            title="Sản phẩm"
            links={[
              ["/mau-thiep", "Mẫu thiệp"],
              ["/khoanh-khac", "Khoảnh khắc cưới"],
              ["/kham-pha", "Khám phá Studio"],
              ["#bang-gia", "Bảng giá"],
              ["#hoi-dap", "Hỏi đáp"],
            ]}
          />
          <FooterCol
            title="Tài khoản"
            links={[
              ["/dang-ky", "Đăng ký"],
              ["/dang-nhap", "Đăng nhập"],
              ["/chinh-sach-quyen-rieng-tu", "Quyền riêng tư"],
            ]}
          />
        </div>
        <p className="mx-auto mt-12 max-w-6xl border-t border-[var(--lx-line)] px-5 pt-6 text-center text-xs text-[var(--lx-dim)]/70">
          © {SITE_NAME} · Ảnh hoa: CC0 / Public Domain
        </p>
      </footer>
    </div>
  );
}

/* ======================================================================= */

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-[var(--lx-gold)]">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map(([href, label]) => (
          <li key={href}>
            {href.startsWith("#") ? (
              <a href={href} className="transition hover:text-[var(--lx-ink)]">
                {label}
              </a>
            ) : (
              <Link href={href} prefetch={false} className="transition hover:text-[var(--lx-ink)]">
                {label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SectionHeading({ eyebrow, title, desc }: { eyebrow: string; title: ReactNode; desc?: string }) {
  return (
    <div className="lp-reveal text-center">
      <p className="lx-eyebrow">{eyebrow}</p>
      <h2 className={`${display.className} mx-auto mt-5 max-w-3xl text-[2.2rem] font-normal leading-[1.1] sm:text-5xl`}>{title}</h2>
      {desc && <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-[var(--lx-dim)]">{desc}</p>}
    </div>
  );
}

function TemplateRow({ ids, duration, reverse }: { ids: string[]; duration: string; reverse?: boolean }) {
  const list = ids.filter(isTemplateId).map(getTemplate);
  return (
    <div className="lp-marquee overflow-hidden py-6">
      <div className={`lp-track flex ${reverse ? "reverse" : ""}`} style={{ "--t": duration } as CSSProperties}>
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0 gap-6 pr-6 sm:gap-8 sm:pr-8" aria-hidden={copy === 1}>
            {list.map((t) => (
              <li key={t.id} className="w-40 shrink-0 sm:w-52">
                <Link href={`/mau-thiep/${t.id}`} prefetch={false} tabIndex={copy === 1 ? -1 : undefined} className="lx-card">
                  <LuxeDevice t={t}>
                    <span className="lx-peek">
                      Xem thử <span aria-hidden>⟶</span>
                    </span>
                  </LuxeDevice>
                  <p className="mt-3 truncate text-[9px] font-semibold uppercase tracking-[0.28em] text-[var(--lx-gold)]">{OPENING_LABEL[t.opening]}</p>
                  <p className={`${display.className} lx-card-name mt-1 truncate text-lg`}>{t.name}</p>
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Hero: điện thoại với phong bì tự mở ---------------- */

function HeroVisual() {
  return (
    <div className="relative mx-auto h-[500px] w-full max-w-[420px] sm:h-[560px]" aria-hidden>
      <span className="lx-halo" />
      <span className="lx-orbit" />

      {/* Hoa thật quanh điện thoại */}
      <img src="/hoa/fern.webp" alt="" className="lp-flower absolute -right-4 top-8 w-32 rotate-45 opacity-80 sm:w-36" style={{ "--d": "0.2s" } as CSSProperties} />
      <img src="/hoa/rose-cream.webp" alt="" className="lp-flower absolute right-0 top-0 z-20 w-28 sm:w-36" style={{ "--d": "0.5s" } as CSSProperties} />
      <img src="/hoa/peony-blush.webp" alt="" className="lp-flower absolute -bottom-2 left-0 z-20 w-32 sm:w-40" style={{ "--d": "0.7s" } as CSSProperties} />
      <img src="/hoa/anemone-white.webp" alt="" className="lp-flower absolute bottom-24 -left-4 z-20 w-16 sm:w-20" style={{ "--d": "0.9s" } as CSSProperties} />

      {/* Điện thoại */}
      <div className="lx-rise absolute left-1/2 top-1/2 z-10 w-[236px] -translate-x-1/2 -translate-y-1/2 sm:w-[260px]" style={{ "--d": "0.3s" } as CSSProperties}>
        <div className="lx-device !rounded-[2.6rem] !p-2.5">
          <div className="absolute left-1/2 top-4 z-20 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
          <div className="lx-hero-screen relative flex aspect-[9/19] flex-col items-center overflow-hidden rounded-[2.1rem] px-4 pt-14 text-center">
            <p className="text-[9px] uppercase tracking-[0.4em] text-[var(--lx-gold)]">Thân mời</p>
            <p className={`${script.className} mt-1 text-2xl text-[var(--lx-gold-hi)]`}>Anh Nam &amp; gia đình</p>

            {/* Phong bì */}
            <div className="lp-env relative mt-[150px] h-[130px] w-[200px] max-w-full">
              <div className="lp-env-back absolute inset-0 rounded-md" />
              <div className="lp-env-card absolute inset-x-3 top-1.5 z-[2] flex h-[118px] flex-col items-center rounded bg-[#fbf6ec] px-2 pt-2 shadow-md">
                <img src="/mau/white-sm.webp" alt="" className="h-11 w-11 rounded-full object-cover ring-2 ring-[#d9bb7f]" />
                <p className={`${script.className} mt-1 whitespace-nowrap text-[16px] leading-[1.05] text-rose-700`}>
                  Minh Khang
                  <br />
                  &amp; Thu Hà
                </p>
                <p className="mt-1 text-[7px] tracking-[0.3em] text-stone-500">20 . 12 . 2027</p>
              </div>
              <div className="lp-env-front absolute inset-0 z-[3] rounded-md" />
              <div className="lp-env-flap absolute inset-x-0 top-0 h-[62%] rounded-t-md" />
              <div className="lp-env-seal absolute left-1/2 top-[48%] z-[5] -ml-5 -mt-5 flex h-10 w-10 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#f1dcaa,#b38a4c_60%,#7a5a2a)] text-sm text-[#3a2410] shadow-lg">
                ♥
              </div>
            </div>
            <p className="lp-tap mt-8 text-[9px] uppercase tracking-[0.35em] text-[var(--lx-gold)]">Chạm để mở thiệp</p>
          </div>
        </div>
      </div>

      {/* Thẻ thông báo nổi */}
      <div className="lx-chip lp-chip absolute left-0 top-[60%] z-30 sm:-left-4" style={{ "--d": "1.2s" } as CSSProperties}>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">✓</span>
        <span className="text-left text-xs">
          <b className="block font-semibold text-[var(--lx-ink)]">Lan Anh sẽ tham dự</b>
          <span className="text-[var(--lx-dim)]">2 người · vừa xong</span>
        </span>
      </div>
      <div className="lx-chip lp-chip absolute right-0 top-[34%] z-30 sm:-right-4" style={{ "--d": "1.6s" } as CSSProperties}>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--lx-gold)]/15 text-[var(--lx-gold-hi)]">✦</span>
        <span className="text-left text-xs">
          <b className="block font-semibold text-[var(--lx-ink)]">Nhận quà mừng</b>
          <span className="text-[var(--lx-dim)]">qua mã VietQR</span>
        </span>
      </div>
      <div className="lx-chip lp-chip absolute bottom-3 right-4 z-30 !rounded-full !py-2" style={{ "--d": "2s" } as CSSProperties}>
        <span className="lp-eq flex h-3.5 items-end gap-0.5">
          {[0, 0.2, 0.4, 0.1].map((d) => (
            <span key={d} className="w-0.5 rounded bg-[var(--lx-gold-hi)]" style={{ height: "100%", "--d": `${d}s` } as CSSProperties} />
          ))}
        </span>
        <span className="text-xs text-[var(--lx-ink)]">Đang phát nhạc cưới</span>
      </div>
    </div>
  );
}

/* ---------------- Ô tính năng ---------------- */

function Tile({
  i,
  className = "",
  eyebrow,
  title,
  desc,
  children,
}: {
  i: number;
  className?: string;
  eyebrow: string;
  title: string;
  desc: string;
  children: ReactNode;
}) {
  return (
    <article className={`lp-tile lp-reveal flex flex-col p-6 sm:p-7 ${className}`} style={{ "--i": i } as CSSProperties}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[var(--lx-gold)]">{eyebrow}</p>
      <h3 className={`${display.className} mt-2.5 text-2xl leading-snug`}>{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[var(--lx-dim)]">{desc}</p>
      <div className="relative mt-6 flex flex-1 items-end justify-center" aria-hidden>
        {children}
      </div>
    </article>
  );
}

function RsvpVisual() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-[1fr_1.3fr]">
      <div className="rounded-2xl bg-rose-50 p-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            ["86", "phản hồi"],
            ["142", "khách"],
            ["9", "vắng"],
          ].map(([n, l]) => (
            <div key={l} className="rounded-xl bg-white py-2 shadow-sm">
              <div className={`${display.className} text-2xl font-semibold text-rose-700`}>{n}</div>
              <div className="text-[10px] text-stone-500">{l}</div>
            </div>
          ))}
        </div>
        <p className="mt-4 flex justify-between text-[11px] text-stone-500">
          <span>Đã phản hồi</span>
          <span>86 / 120</span>
        </p>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white">
          <div className="lp-bar h-full w-[72%] rounded-full bg-gradient-to-r from-orange-400 to-rose-500" />
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        {[
          ["Gia đình chú Tư", "4 người", "bg-emerald-100 text-emerald-700"],
          ["Lớp 12A1", "12 người", "bg-emerald-100 text-emerald-700"],
          ["Chị Hạnh", "Chưa chắc", "bg-amber-100 text-amber-700"],
          ["Anh Minh", "Vắng mặt", "bg-stone-100 text-stone-500"],
        ].map(([n, s, c], k) => (
          <li
            key={n}
            className="lp-row flex items-center justify-between rounded-xl border border-stone-100 bg-white px-3 py-2 shadow-sm"
            style={{ "--d": `${k * 0.35}s` } as CSSProperties}
          >
            <span className="font-medium text-stone-700">{n}</span>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${c}`}>{s}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function InviteVisual() {
  return (
    <div className="w-full">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-rose-500 to-orange-400 p-5 text-center text-white shadow-lg">
        <span className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-white/10" />
        <p className="text-[10px] uppercase tracking-[0.35em] text-white/70">Thân mời</p>
        <p className={`${script.className} mt-1 h-10 whitespace-nowrap text-[24px] leading-10 sm:text-[26px]`}>
          <span className="lp-type">Anh Nam và gia đình</span>
          <span className="lp-caret ml-0.5 inline-block h-6 w-px translate-y-1 bg-white" />
        </p>
      </div>
      <p className="mt-3 truncate rounded-xl bg-stone-50 px-3 py-2 font-mono text-[11px] text-stone-500">…/thiep/khang-ha?khach=Anh Nam</p>
    </div>
  );
}

/** Mã QR minh họa (giả, cố định) */
function FakeQr() {
  const n = 21;
  const cells: [number, number][] = [];
  let seed = 11;
  const inFinder = (x: number, y: number) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      seed = (seed * 9301 + 49297) % 233280;
      if (!inFinder(x, y) && seed / 233280 < 0.48) cells.push([x, y]);
    }
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="7" height="7" fill="#1a1410" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="white" />
      <rect x={x + 2} y={y + 2} width="3" height="3" fill="#1a1410" />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className="h-full w-full" shapeRendering="crispEdges">
      {cells.map(([x, y]) => (
        <rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" fill="#1a1410" />
      ))}
      {finder(0, 0)}
      {finder(n - 7, 0)}
      {finder(0, n - 7)}
    </svg>
  );
}

function GiftVisual() {
  return (
    <div className="relative">
      <div className="relative h-32 w-32 rounded-2xl bg-white p-2.5 shadow-lg ring-1 ring-stone-100">
        <FakeQr />
        <span className="lp-scan absolute inset-x-1 h-0.5 rounded-full bg-rose-500 shadow-[0_0_12px_2px_rgb(244_63_94/0.6)]" />
      </div>
      <div className="lp-toast absolute -right-16 -top-4 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
        ✓ Đã nhận quà
      </div>
    </div>
  );
}

function MusicVisual() {
  return (
    <div className="flex w-full items-center gap-4 rounded-2xl bg-[#1a1410] p-4 text-white">
      <div className="lp-vinyl h-16 w-16 shrink-0 rounded-full shadow-lg" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">Nhạc cưới của chúng mình</p>
        <p className="text-[11px] text-white/60">Bài 2 / 5 · khách yêu cầu</p>
        <div className="lp-eq mt-2 flex h-6 items-end gap-1">
          {[0, 0.3, 0.15, 0.45, 0.05, 0.35, 0.2, 0.5, 0.1, 0.4].map((d, k) => (
            <span key={k} className="w-1.5 rounded-sm bg-gradient-to-t from-rose-500 to-orange-300" style={{ height: "100%", "--d": `${d}s` } as CSSProperties} />
          ))}
        </div>
      </div>
    </div>
  );
}

function LunarVisual() {
  return (
    <div className="w-full rounded-2xl bg-gradient-to-br from-rose-500 to-orange-400 p-5 text-center text-white">
      <div className="flex items-center justify-center gap-4">
        <span className="text-[10px] uppercase leading-tight tracking-[0.2em] text-white/70">
          Tháng
          <br />
          12
        </span>
        <span className={`${display.className} relative text-5xl font-semibold`}>
          20
          <span className="lp-heartbeat absolute -right-4 -top-1 text-base text-orange-200">♥</span>
        </span>
        <span className="text-[10px] uppercase leading-tight tracking-[0.2em] text-white/70">
          Năm
          <br />
          2027
        </span>
      </div>
      <p className="mt-2 text-xs italic text-white/75">(Tức ngày 23 tháng 11 năm Đinh Mùi)</p>
    </div>
  );
}

function AlbumVisual() {
  return (
    <div className="lp-fan relative flex h-36 w-full items-end justify-center">
      {["/mau/red-sm.webp", "/mau/white-sm.webp", "/mau/rings-sm.webp"].map((src, k) => (
        <div key={src} className={`absolute bottom-0 w-24 bg-white p-1.5 pb-5 shadow-lg ${k === 1 ? "z-10" : ""}`}>
          <img src={src} alt="" className="aspect-square w-full object-cover" />
        </div>
      ))}
    </div>
  );
}

function EditorVisual() {
  return (
    <div className="grid w-full items-end gap-5 sm:grid-cols-[1.4fr_1fr]">
      <div className="space-y-3 rounded-2xl bg-stone-50 p-4 ring-1 ring-stone-100">
        <div className="flex gap-1.5">
          {["Mẫu", "Cặp đôi", "Lễ cưới", "Nhạc"].map((s, k) => (
            <span key={s} className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${k === 1 ? "bg-rose-500 text-white" : "bg-white text-stone-500"}`}>
              {s}
            </span>
          ))}
        </div>
        {[
          ["Tên chú rể", "Minh Khang"],
          ["Tên cô dâu", "Thu Hà"],
        ].map(([l, v], k) => (
          <div key={l}>
            <p className="text-[10px] font-semibold text-stone-500">{l}</p>
            <div className="mt-1 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-700">
              <span className="lp-type" style={{ animationDelay: `${k * 0.6}s` }}>
                {v}
              </span>
              {k === 1 && <span className="lp-caret ml-0.5 inline-block h-4 w-px translate-y-0.5 bg-rose-500" />}
            </div>
          </div>
        ))}
      </div>
      <div className="mx-auto w-36 rounded-[1.6rem] bg-[#1c1917] p-1.5 shadow-xl">
        <div className="flex aspect-[9/16] flex-col items-center justify-center rounded-[1.2rem] bg-gradient-to-b from-rose-50 to-white text-center">
          <img src="/hoa/rose-pink.webp" alt="" className="w-12" />
          <p className={`${script.className} mt-1 text-lg leading-tight text-rose-700`}>
            <span className="lp-type">Minh Khang</span>
            <br />
            &amp; <span className="lp-type" style={{ animationDelay: "0.6s" }}>Thu Hà</span>
          </p>
          <p className="mt-1 text-[7px] tracking-[0.3em] text-stone-500">20 . 12 . 2027</p>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Bảng giá ---------------- */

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
      className={`lp-reveal relative flex flex-col rounded-[1.75rem] p-7 sm:p-8 ${highlight ? "lp-glow-border md:-translate-y-3" : "lx-plan"}`}
      style={{ "--i": i } as CSSProperties}
    >
      {highlight && (
        <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-rose-500 via-pink-500 to-orange-400 px-4 py-1 text-[10px] font-bold uppercase tracking-[0.25em] text-white shadow-md">
          ✦ Được chọn nhiều
        </span>
      )}
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.35em] text-[var(--lx-gold)]">{name}</h3>
      <div className="mt-4 flex items-baseline gap-2">
        <span className={`${display.className} text-5xl lining-nums ${highlight ? "lx-gold-text" : ""}`}>{price}</span>
        <span className="text-sm text-[var(--lx-dim)]">/ đám cưới</span>
      </div>
      <div className="lx-rule mt-7" />
      <ul className="mt-7 flex-1 space-y-3 text-sm text-[var(--lx-ink)]/90">
        {features.map((f) => (
          <li key={f} className="flex gap-3">
            <span className="mt-[3px] text-[11px] text-[var(--lx-gold)]" aria-hidden>
              ✦
            </span>
            {f}
          </li>
        ))}
      </ul>
      <Link href={CREATE_HREF} className={`lx-btn mt-9 justify-center ${highlight ? "lx-btn-gold" : "lx-btn-ghost"}`}>
        {cta}
      </Link>
    </div>
  );
}

/* ---------------- Biểu tượng ---------------- */

const iconProps = { viewBox: "0 0 24 24", className: "h-8 w-8", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function PaletteIcon() {
  return (
    <svg {...iconProps}>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  );
}

function PenIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17v3z" />
      <path d="M14.5 7.5l3 3" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg {...iconProps}>
      <path d="M21 3L10 14" />
      <path d="M21 3l-7 18-4-7-7-4 18-7z" />
    </svg>
  );
}
