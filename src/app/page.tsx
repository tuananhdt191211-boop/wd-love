/* eslint-disable @next/next/no-img-element -- ảnh tĩnh đã nén sẵn trong public/hoa và public/mau */
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { HeaderAccount } from "@/components/HeaderAccount";
import { PLANS, formatVnd } from "@/lib/plans";
import { SITE_NAME } from "@/lib/site";
import { OPENING_LABEL, TEMPLATES, getTemplate, isTemplateId } from "@/templates";
import { TemplateThumb } from "@/templates/TemplateThumb";
import { display, script } from "./landing-fonts";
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
    `Tạo và gửi thiệp hoàn toàn miễn phí. Khi cần thêm mẫu Premium, hộp quà mừng, album lớn và slide chiếu tiệc, bạn nâng cấp ${formatVnd(PLANS.PREMIUM.price)} cho mỗi đám cưới, trả một lần, không gia hạn.`,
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

/** Cánh hoa rơi trên phần đầu (vị trí cố định để HTML tĩnh giống nhau mỗi lần render) */
const PETALS = [
  [6, 14, 13, 0, 40],
  [16, 10, 17, 4, -30],
  [28, 16, 15, 8, 60],
  [41, 9, 19, 2, -50],
  [53, 13, 14, 11, 30],
  [64, 11, 18, 6, -40],
  [76, 15, 16, 1, 50],
  [87, 10, 20, 9, -20],
  [95, 12, 15, 5, -60],
  [34, 8, 22, 13, 20],
].map(([x, s, t, d, dx]) => ({ "--x": `${x}%`, "--s": `${s}px`, "--t": `${t}s`, "--d": `-${d}s`, "--dx": `${dx}px` }) as CSSProperties);

const HEARTS = [
  [8, 22, 11, 0],
  [20, 14, 9, 3],
  [33, 30, 13, 6],
  [47, 18, 10, 1],
  [60, 26, 12, 5],
  [72, 16, 9, 8],
  [84, 24, 14, 2],
  [93, 12, 10, 7],
].map(([x, s, t, d]) => ({ "--x": `${x}%`, "--s": `${s}px`, "--t": `${t}s`, "--d": `-${d}s` }) as CSSProperties);

export default function Home() {
  const free = PLANS.FREE;
  const premium = PLANS.PREMIUM;
  const openings = Object.values(OPENING_LABEL);

  return (
    <div className="lp flex flex-1 flex-col overflow-x-clip text-stone-800">
      {/* ================= Header ================= */}
      <header className="lp-header sticky top-0 z-40 h-[68px] backdrop-blur-md">
        <div className="mx-auto flex h-full w-full max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="hidden h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br sm:flex from-[#e48ba0] to-[#8f3550] text-white shadow-md">
              <HeartIcon className="h-4 w-4" />
            </span>
            <span className={`${script.className} whitespace-nowrap text-[26px] leading-none text-[#8f3550] sm:text-3xl`}>{SITE_NAME}</span>
          </Link>
          <nav className="lp-nav hidden items-center gap-7 text-sm font-semibold text-stone-600 md:flex">
            <a href="#mau-thiep" className="hover:text-stone-900">
              Mẫu thiệp
            </a>
            <a href="#tinh-nang" className="hover:text-stone-900">
              Tính năng
            </a>
            <Link href="/khoanh-khac" className="hover:text-stone-900">
              Khoảnh khắc
            </Link>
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
        {/* ================= Hero ================= */}
        <section className="relative -mt-[68px] overflow-hidden pt-[68px]">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#fbeff1] via-[#fdf7f4] to-[#fdfaf7]" aria-hidden>
            <span className="lp-blob left-[-8%] top-[-10%] h-[420px] w-[420px] bg-[#f6c1cd]" />
            <span className="lp-blob right-[-6%] top-[10%] h-[380px] w-[380px] bg-[#f3dcb8]" style={{ animationDelay: "-6s" }} />
            <span className="lp-blob bottom-[-15%] left-[30%] h-[360px] w-[360px] bg-[#e9c6e3]" style={{ animationDelay: "-12s" }} />
            <span className="absolute inset-0 bg-[radial-gradient(rgb(143_53_80/0.08)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
          </div>
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {PETALS.map((style, i) => (
              <span key={i} className="lp-petal" style={style} />
            ))}
          </div>

          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 pb-24 pt-12 md:grid-cols-[1.05fr_1fr] md:pb-32 md:pt-20">
            <div className="text-center md:text-left">
              <p
                className="lp-in inline-flex items-center gap-2.5 rounded-full border border-[#c2566f]/20 bg-white/70 px-4 py-1.5 text-sm font-semibold text-[#8f3550] shadow-sm backdrop-blur"
                style={{ "--d": "0.05s" } as CSSProperties}
              >
                <span className="lp-dot h-2 w-2 rounded-full bg-[#c2566f]" />
                {TEMPLATES.length} mẫu thiệp · {openings.length} kiểu mở đầu
              </p>
              <h1 className={`${display.className} mt-7 text-[2.7rem] font-semibold leading-[1.08] text-[#3f1a2a] sm:text-6xl`}>
                <span className="lp-in block" style={{ "--d": "0.15s" } as CSSProperties}>
                  Thiệp cưới online
                </span>
                <span className="lp-in relative mt-1 inline-block" style={{ "--d": "0.3s" } as CSSProperties}>
                  <span className={`${script.className} lp-shimmer px-1 text-[3.6rem] font-normal leading-[1.25] sm:text-[5rem]`}>
                    đẹp như chuyện tình
                  </span>
                  <svg viewBox="0 0 400 24" className="lp-underline absolute -bottom-2 left-0 h-5 w-full" aria-hidden>
                    <path d="M4 16 C 90 4, 180 22, 260 10 S 370 6, 396 14" fill="none" stroke="#c9a36a" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </span>
              </h1>
              <p className="lp-in mx-auto mt-8 max-w-lg text-lg leading-relaxed text-stone-600 md:mx-0" style={{ "--d": "0.45s" } as CSSProperties}>
                Chọn mẫu, điền thông tin, gửi một đường link qua Zalo hay Facebook. Khách mở phong bì, nghe nhạc, xác nhận
                tham dự và mừng cưới ngay trên điện thoại.
              </p>
              <div className="lp-in mt-9 flex flex-wrap justify-center gap-3 md:justify-start" style={{ "--d": "0.6s" } as CSSProperties}>
                <Link href="/dang-ky" className="lp-btn">
                  Tạo thiệp miễn phí <span className="lp-arrow">→</span>
                </Link>
                <Link href="/mau-thiep" className="lp-btn-ghost">
                  Xem {TEMPLATES.length} mẫu
                </Link>
              </div>
              <dl className="lp-in mx-auto mt-12 grid max-w-md grid-cols-3 gap-4 md:mx-0" style={{ "--d": "0.75s" } as CSSProperties}>
                {[
                  [`${TEMPLATES.length}`, "mẫu thiệp"],
                  [`${openings.length}`, "màn mở đầu"],
                  ["0đ", "để bắt đầu"],
                ].map(([n, l]) => (
                  <div key={l} className="rounded-2xl border border-white bg-white/60 px-3 py-3 text-center shadow-sm backdrop-blur">
                    <dt className={`${display.className} text-3xl font-semibold lining-nums text-[#8f3550]`}>{n}</dt>
                    <dd className="mt-0.5 text-xs text-stone-500">{l}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <HeroVisual />
          </div>
        </section>

        {/* ================= Dải kiểu mở đầu ================= */}
        <div className="relative z-10 -mx-12 -my-6 -rotate-2 bg-gradient-to-r from-[#8f3550] via-[#c2566f] to-[#8f3550] py-4 shadow-xl" aria-label="Các kiểu mở đầu thiệp">
          <div className="lp-marquee overflow-hidden">
            <div className="lp-track flex" style={{ "--t": "45s" } as CSSProperties}>
              {[0, 1].map((copy) => (
                <ul key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
                  {openings.map((o) => (
                    <li key={o} className={`${display.className} flex items-center whitespace-nowrap px-6 text-2xl italic text-white`}>
                      {o}
                      <span className="ml-12 text-base not-italic text-[#f3d9a4]">✿</span>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>

        {/* ================= Mẫu thiệp ================= */}
        <section id="mau-thiep" className="scroll-mt-20 bg-white pb-24 pt-28">
          <div className="mx-auto max-w-6xl px-6">
            <SectionHeading
              eyebrow="Mẫu thiệp"
              title={
                <>
                  Chọn <em className="lp-shimmer">phong cách</em> của hai bạn
                </>
              }
              desc="Hoa tươi, tối giản, truyền thống, Hàn Quốc, đen vàng… Mỗi mẫu có màn mở đầu, chữ chuyển động và hiệu ứng riêng."
            />
          </div>
          <div className="mt-14 space-y-6">
            <TemplateRow ids={ROW_A} duration="80s" />
            <TemplateRow ids={ROW_B} duration="95s" reverse />
          </div>
          <div className="mt-14 text-center">
            <Link href="/mau-thiep" className="lp-btn">
              Khám phá tất cả {TEMPLATES.length} mẫu <span className="lp-arrow">→</span>
            </Link>
          </div>
        </section>

        {/* ================= 3 bước ================= */}
        <section className="relative overflow-hidden py-24">
          <img
            src="/hoa/peony-blush.webp"
            alt=""
            aria-hidden
            className="lp-parallax pointer-events-none absolute -left-16 top-10 w-44 opacity-80 drop-shadow-xl md:w-56"
          />
          <img
            src="/hoa/rose-cream.webp"
            alt=""
            aria-hidden
            className="lp-parallax pointer-events-none absolute -right-12 bottom-6 w-40 rotate-12 opacity-80 drop-shadow-xl md:w-52"
          />
          <div className="relative mx-auto max-w-6xl px-6">
            <SectionHeading eyebrow="Đơn giản" title="Có thiệp cưới chỉ trong 3 bước" />
            <div className="relative mt-16">
              <div className="lp-draw-line absolute left-[16%] right-[16%] top-10 hidden h-0.5 bg-gradient-to-r from-[#e48ba0] via-[#c9a36a] to-[#8f3550] md:block" aria-hidden />
              <ol className="grid gap-8 md:grid-cols-3">
                {[
                  ["Chọn mẫu", `${TEMPLATES.length} mẫu, đổi mẫu lúc nào cũng được mà không mất thông tin.`, <PaletteIcon key="i" />],
                  ["Điền thông tin", "Tên cô dâu chú rể, gia đình hai họ, giờ, địa điểm. Xem trước trực tiếp khi gõ.", <PenIcon key="i" />],
                  ["Gửi thiệp", "Gửi link qua Zalo, Facebook, tin nhắn hoặc in mã QR lên thiệp giấy.", <SendIcon key="i" />],
                ].map(([title, desc, icon], i) => (
                  <li key={i} className="lp-reveal relative text-center" style={{ "--i": i } as CSSProperties}>
                    <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white text-[#c2566f] shadow-[0_16px_40px_-16px_rgb(143_53_80/0.5)] ring-8 ring-[#fbeff1]">
                      {icon}
                      <span className={`${display.className} absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#8f3550] text-sm font-semibold text-white`}>
                        {i + 1}
                      </span>
                    </div>
                    <h3 className={`${display.className} mt-6 text-2xl font-semibold text-[#3f1a2a]`}>{title}</h3>
                    <p className="mx-auto mt-2 max-w-xs text-stone-600">{desc}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ================= Tính năng (bento) ================= */}
        <section id="tinh-nang" className="scroll-mt-20 bg-gradient-to-b from-[#fdfaf7] via-[#fbf0f2] to-[#fdfaf7] py-24">
          <div className="mx-auto max-w-6xl px-6">
            <SectionHeading
              eyebrow="Tính năng"
              title={
                <>
                  Mọi thứ cho ngày vui, <em className="lp-shimmer">trong một đường link</em>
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
        <section id="bang-gia" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-4xl px-6">
            <SectionHeading
              eyebrow="Bảng giá"
              title="Trả một lần cho mỗi đám cưới"
              desc="Không gia hạn, không phí ẩn. Tạo thiệp miễn phí trước, ưng ý rồi mới nâng cấp."
            />
            <div className="mt-14 grid items-stretch gap-6 sm:grid-cols-2">
              <PriceCard
                i={0}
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
                i={1}
                highlight
                name={premium.label}
                price={formatVnd(premium.price)}
                features={[
                  `Tất cả ${TEMPLATES.length} mẫu, kể cả hoa tươi, đen vàng, điện ảnh…`,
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

        {/* ================= Hỏi đáp ================= */}
        <section id="hoi-dap" className="scroll-mt-20 bg-white py-24">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 md:grid-cols-[1fr_1.6fr]">
            <div className="md:sticky md:top-28 md:self-start">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-[#c2566f]">Hỏi đáp</p>
              <h2 className={`${display.className} mt-3 text-4xl font-semibold leading-tight text-[#3f1a2a]`}>
                Câu hỏi
                <br />
                <span className={`${script.className} lp-shimmer text-6xl font-normal`}>thường gặp</span>
              </h2>
              <p className="mt-4 text-stone-600">Chưa thấy câu trả lời? Cứ tạo thử một thiệp miễn phí, không cần thẻ thanh toán.</p>
              <img src="/hoa/rose-pink-stem.webp" alt="" aria-hidden className="lp-float mt-8 hidden w-40 -rotate-12 drop-shadow-lg md:block" />
            </div>
            <div className="lp-faq space-y-3">
              {FAQ.map(([q, a], i) => (
                <details
                  key={q}
                  className="lp-reveal group rounded-2xl border border-stone-200 bg-[#fdfaf7] px-6 py-4 transition open:border-[#c2566f]/40 open:bg-white open:shadow-[0_20px_40px_-28px_rgb(143_53_80/0.5)]"
                  style={{ "--i": i % 3 } as CSSProperties}
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-[#3f1a2a]">
                    {q}
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fbeff1] text-lg text-[#c2566f] transition duration-300 group-open:rotate-45 group-open:bg-[#c2566f] group-open:text-white">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 leading-relaxed text-stone-600">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ================= Kêu gọi cuối ================= */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#8f3550] via-[#b04864] to-[#3f1a2a] py-28 text-center text-white">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            {HEARTS.map((style, i) => (
              <span key={i} className="lp-rise" style={style}>
                ♥
              </span>
            ))}
          </div>
          <img src="/hoa/peony-pink.webp" alt="" aria-hidden className="lp-flower pointer-events-none absolute -left-10 -top-8 w-48 md:w-64" />
          <img
            src="/hoa/roses-pink.webp"
            alt=""
            aria-hidden
            className="lp-flower pointer-events-none absolute -bottom-10 -right-10 w-48 -scale-x-100 md:w-64"
            style={{ "--d": "0.5s" } as CSSProperties}
          />
          <div className="lp-reveal relative mx-auto max-w-2xl px-6">
            <p className={`${script.className} text-5xl text-[#f3d9a4] sm:text-6xl`}>Ngày vui đã gần</p>
            <h2 className={`${display.className} mt-3 text-4xl font-semibold sm:text-5xl`}>Gửi lời mời thật đẹp ngay hôm nay</h2>
            <p className="mt-4 text-lg text-white/80">Tạo miễn phí trong vài phút, không cần thẻ thanh toán.</p>
            <Link
              href="/dang-ky"
              className="lp-btn mt-10 !bg-none !bg-white !text-[#8f3550] shadow-[0_20px_40px_-15px_rgb(0_0_0/0.5)]"
            >
              Tạo thiệp ngay <span className="lp-arrow">→</span>
            </Link>
          </div>
        </section>
      </main>

      {/* ================= Footer ================= */}
      <footer className="bg-[#2a1019] py-14 text-sm text-white/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 sm:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <p className={`${script.className} text-4xl text-white`}>{SITE_NAME}</p>
            <p className="mt-3 max-w-xs">Thiệp cưới online, album ảnh cưới và slide chiếu tiệc cưới.</p>
          </div>
          <div>
            <p className="font-semibold text-white">Sản phẩm</p>
            <ul className="mt-3 space-y-2">
              <li>
                <Link href="/mau-thiep" className="hover:text-white">
                  Mẫu thiệp
                </Link>
              </li>
              <li>
                <Link href="/khoanh-khac" className="hover:text-white">
                  Khoảnh khắc cưới
                </Link>
              </li>
              <li>
                <a href="#bang-gia" className="hover:text-white">
                  Bảng giá
                </a>
              </li>
              <li>
                <a href="#hoi-dap" className="hover:text-white">
                  Hỏi đáp
                </a>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-semibold text-white">Tài khoản</p>
            <ul className="mt-3 space-y-2">
              <li>
                <Link href="/dang-ky" className="hover:text-white">
                  Đăng ký
                </Link>
              </li>
              <li>
                <Link href="/dang-nhap" className="hover:text-white">
                  Đăng nhập
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <p className="mx-auto mt-12 max-w-6xl border-t border-white/10 px-6 pt-6 text-center text-white/40">
          © {SITE_NAME} · Ảnh hoa: CC0 / Public Domain
        </p>
      </footer>
    </div>
  );
}

/* ======================================================================= */

function SectionHeading({ eyebrow, title, desc }: { eyebrow: string; title: ReactNode; desc?: string }) {
  return (
    <div className="lp-reveal text-center">
      <p className="inline-flex items-center gap-3 text-sm font-semibold uppercase tracking-[0.3em] text-[#c2566f]">
        <span className="h-px w-8 bg-[#c2566f]/50" />
        {eyebrow}
        <span className="h-px w-8 bg-[#c2566f]/50" />
      </p>
      <h2 className={`${display.className} mx-auto mt-4 max-w-3xl text-4xl font-semibold leading-tight text-[#3f1a2a] sm:text-5xl`}>{title}</h2>
      {desc && <p className="mx-auto mt-4 max-w-2xl text-lg text-stone-600">{desc}</p>}
    </div>
  );
}

function TemplateRow({ ids, duration, reverse }: { ids: string[]; duration: string; reverse?: boolean }) {
  const list = ids.filter(isTemplateId).map(getTemplate);
  return (
    <div className="lp-marquee overflow-hidden py-4">
      <div className={`lp-track flex ${reverse ? "reverse" : ""}`} style={{ "--t": duration } as CSSProperties}>
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0 gap-6 pr-6" aria-hidden={copy === 1}>
            {list.map((t) => (
              <li key={t.id} className="w-44 shrink-0 sm:w-52">
                <Link href={`/mau-thiep/${t.id}`} tabIndex={copy === 1 ? -1 : undefined} className="group block">
                  <div className="lp-card-tilt relative overflow-hidden rounded-2xl shadow-md ring-1 ring-black/5">
                    <TemplateThumb template={t} />
                    <span className="absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-8 text-left text-xs font-semibold text-white transition duration-300 group-hover:translate-y-0">
                      {OPENING_LABEL[t.opening]} · Xem thử →
                    </span>
                    {!t.premium && (
                      <span className="absolute left-2 top-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">Miễn phí</span>
                    )}
                  </div>
                  <p className="mt-2.5 text-center text-sm font-semibold text-stone-700">{t.name}</p>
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
    <div className="relative mx-auto h-[560px] w-full max-w-[440px]" aria-hidden>
      {/* Huy hiệu chữ xoay */}
      <svg viewBox="0 0 120 120" className="lp-badge absolute -left-2 top-2 z-20 h-28 w-28">
        <defs>
          <path id="lp-circle" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" />
        </defs>
        <circle cx="60" cy="60" r="58" fill="white" opacity="0.85" />
        {/* textLength = chu vi vòng tròn (2π·44 ≈ 276): chữ dàn đều vừa khít một vòng */}
        <text fontSize="9" fill="#8f3550" fontWeight="600">
          <textPath href="#lp-circle" textLength="270" lengthAdjust="spacing">
            GỬI MỘT LINK • MỜI CẢ TRĂM KHÁCH •
          </textPath>
        </text>
        <text x="60" y="68" textAnchor="middle" fontSize="24" fill="#c2566f">
          ♥
        </text>
      </svg>

      {/* Hoa thật quanh điện thoại */}
      <img src="/hoa/fern.webp" alt="" className="lp-flower absolute -right-6 top-6 w-36 rotate-45" style={{ "--d": "0.2s" } as CSSProperties} />
      <img src="/hoa/rose-pink.webp" alt="" className="lp-flower absolute -right-4 top-0 z-20 w-36" style={{ "--d": "0.5s" } as CSSProperties} />
      <img src="/hoa/peony-blush.webp" alt="" className="lp-flower absolute -bottom-2 -left-4 z-20 w-40" style={{ "--d": "0.7s" } as CSSProperties} />
      <img src="/hoa/anemone-white.webp" alt="" className="lp-flower absolute bottom-24 -left-8 z-20 w-20" style={{ "--d": "0.9s" } as CSSProperties} />

      {/* Điện thoại */}
      <div className="lp-in absolute left-1/2 top-1/2 z-10 w-[260px] -translate-x-1/2 -translate-y-1/2" style={{ "--d": "0.3s" } as CSSProperties}>
        <div className="lp-phone relative rounded-[2.6rem] p-2.5">
          <div className="absolute left-1/2 top-2.5 z-20 h-5 w-24 -translate-x-1/2 rounded-b-2xl bg-[#1c1917]" />
          <div className="relative flex aspect-[9/19] flex-col items-center overflow-hidden rounded-[2.1rem] bg-gradient-to-b from-[#fbeff1] to-[#f6dce2] px-4 pt-14 text-center">
            <p className="text-[9px] uppercase tracking-[0.35em] text-[#8f3550]/70">Thân mời</p>
            <p className={`${script.className} mt-1 text-2xl text-[#8f3550]`}>Anh Nam &amp; gia đình</p>

            {/* Phong bì */}
            <div className="lp-env relative mt-[150px] h-[130px] w-[200px]">
              <div className="lp-env-back absolute inset-0 rounded-md" />
              <div className="lp-env-card absolute inset-x-3 top-1.5 z-[2] flex h-[118px] flex-col items-center rounded bg-[#fffaf6] px-2 pt-2 shadow-md">
                <img src="/mau/white-sm.webp" alt="" className="h-11 w-11 rounded-full object-cover ring-2 ring-[#f3d9a4]" />
                <p className={`${script.className} mt-1 whitespace-nowrap text-[16px] leading-[1.05] text-[#8f3550]`}>
                  Minh Khang
                  <br />
                  &amp; Thu Hà
                </p>
                <p className="mt-1 text-[7px] tracking-[0.3em] text-stone-500">20 . 12 . 2027</p>
              </div>
              <div className="lp-env-front absolute inset-0 z-[3] rounded-md" />
              <div className="lp-env-flap absolute inset-x-0 top-0 h-[62%] rounded-t-md" />
              <div className="lp-env-seal absolute left-1/2 top-[48%] z-[5] -ml-5 -mt-5 flex h-10 w-10 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#e9c27c,#b38440)] text-sm text-[#5a2a12] shadow-lg">
                ♥
              </div>
            </div>
            <p className="lp-tap mt-8 text-[9px] uppercase tracking-[0.3em] text-[#8f3550]/70">Chạm để mở thiệp</p>
          </div>
        </div>
      </div>

      {/* Thẻ thông báo nổi */}
      <div className="lp-chip absolute -left-4 top-[62%] z-30 flex items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-xl" style={{ "--d": "1.2s" } as CSSProperties}>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">✓</span>
        <span className="text-left text-xs">
          <b className="block text-stone-800">Lan Anh sẽ tham dự</b>
          <span className="text-stone-500">2 người · vừa xong</span>
        </span>
      </div>
      <div className="lp-chip absolute -right-4 top-[36%] z-30 flex items-center gap-2.5 rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-xl" style={{ "--d": "1.6s" } as CSSProperties}>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fbeff1] text-[#c2566f]">🎁</span>
        <span className="text-left text-xs">
          <b className="block text-stone-800">Nhận quà mừng</b>
          <span className="text-stone-500">qua mã VietQR</span>
        </span>
      </div>
      <div className="lp-chip absolute bottom-3 right-6 z-30 flex items-center gap-2 rounded-full bg-[#3f1a2a] px-4 py-2 text-xs text-white shadow-xl" style={{ "--d": "2s" } as CSSProperties}>
        <span className="lp-eq flex h-3.5 items-end gap-0.5">
          {[0, 0.2, 0.4, 0.1].map((d) => (
            <span key={d} className="w-0.5 rounded bg-[#f3d9a4]" style={{ height: "100%", "--d": `${d}s` } as CSSProperties} />
          ))}
        </span>
        Đang phát nhạc cưới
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
    <article className={`lp-tile lp-reveal flex flex-col p-7 ${className}`} style={{ "--i": i } as CSSProperties}>
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#c2566f]">{eyebrow}</p>
      <h3 className={`${display.className} mt-2 text-2xl font-semibold leading-snug text-[#3f1a2a]`}>{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-stone-600">{desc}</p>
      <div className="relative mt-6 flex flex-1 items-end justify-center" aria-hidden>
        {children}
      </div>
    </article>
  );
}

function RsvpVisual() {
  return (
    <div className="grid w-full gap-4 sm:grid-cols-[1fr_1.3fr]">
      <div className="rounded-2xl bg-[#fbeff1] p-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            ["86", "phản hồi"],
            ["142", "khách"],
            ["9", "vắng"],
          ].map(([n, l]) => (
            <div key={l} className="rounded-xl bg-white py-2 shadow-sm">
              <div className={`${display.className} text-2xl font-semibold text-[#8f3550]`}>{n}</div>
              <div className="text-[10px] text-stone-500">{l}</div>
            </div>
          ))}
        </div>
        <p className="mt-4 flex justify-between text-[11px] text-stone-500">
          <span>Đã phản hồi</span>
          <span>86 / 120</span>
        </p>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white">
          <div className="lp-bar h-full w-[72%] rounded-full bg-gradient-to-r from-[#e48ba0] to-[#8f3550]" />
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
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#c2566f] to-[#8f3550] p-5 text-center text-white shadow-lg">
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
      <rect x={x} y={y} width="7" height="7" fill="#3f1a2a" />
      <rect x={x + 1} y={y + 1} width="5" height="5" fill="white" />
      <rect x={x + 2} y={y + 2} width="3" height="3" fill="#3f1a2a" />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className="h-full w-full" shapeRendering="crispEdges">
      {cells.map(([x, y]) => (
        <rect key={`${x}.${y}`} x={x} y={y} width="1" height="1" fill="#3f1a2a" />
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
        <span className="lp-scan absolute inset-x-1 h-0.5 rounded-full bg-[#c2566f] shadow-[0_0_12px_2px_rgb(194_86_111/0.6)]" />
      </div>
      <div className="lp-toast absolute -right-16 -top-4 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg">
        ✓ Đã nhận quà
      </div>
    </div>
  );
}

function MusicVisual() {
  return (
    <div className="flex w-full items-center gap-4 rounded-2xl bg-[#3f1a2a] p-4 text-white">
      <div className="lp-vinyl h-16 w-16 shrink-0 rounded-full shadow-lg" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">Nhạc cưới của chúng mình</p>
        <p className="text-[11px] text-white/60">Bài 2 / 5 · khách yêu cầu</p>
        <div className="lp-eq mt-2 flex h-6 items-end gap-1">
          {[0, 0.3, 0.15, 0.45, 0.05, 0.35, 0.2, 0.5, 0.1, 0.4].map((d, k) => (
            <span key={k} className="w-1.5 rounded-sm bg-gradient-to-t from-[#c2566f] to-[#f3d9a4]" style={{ height: "100%", "--d": `${d}s` } as CSSProperties} />
          ))}
        </div>
      </div>
    </div>
  );
}

function LunarVisual() {
  return (
    <div className="w-full rounded-2xl bg-gradient-to-br from-[#8f3550] to-[#5a1f33] p-5 text-center text-white">
      <div className="flex items-center justify-center gap-4">
        <span className="text-[10px] uppercase leading-tight tracking-[0.2em] text-white/70">
          Tháng
          <br />
          12
        </span>
        <span className={`${display.className} relative text-5xl font-semibold`}>
          20
          <span className="lp-heartbeat absolute -right-4 -top-1 text-base text-[#f3d9a4]">♥</span>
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
            <span key={s} className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${k === 1 ? "bg-[#c2566f] text-white" : "bg-white text-stone-500"}`}>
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
              {k === 1 && <span className="lp-caret ml-0.5 inline-block h-4 w-px translate-y-0.5 bg-[#c2566f]" />}
            </div>
          </div>
        ))}
      </div>
      <div className="mx-auto w-36 rounded-[1.6rem] bg-[#1c1917] p-1.5 shadow-xl">
        <div className="flex aspect-[9/16] flex-col items-center justify-center rounded-[1.2rem] bg-gradient-to-b from-[#fbeff1] to-white text-center">
          <img src="/hoa/rose-pink.webp" alt="" className="w-12" />
          <p className={`${script.className} mt-1 text-lg leading-tight text-[#8f3550]`}>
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
}: {
  i: number;
  name: string;
  price: string;
  features: string[];
  highlight?: boolean;
}) {
  return (
    <div
      className={`lp-reveal relative flex flex-col rounded-[1.75rem] p-8 ${
        highlight ? "lp-glow-border shadow-[0_40px_80px_-40px_rgb(143_53_80/0.6)] sm:-translate-y-3" : "border border-stone-200 bg-white"
      }`}
      style={{ "--i": i } as CSSProperties}
    >
      {highlight && (
        <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-[#c2566f] to-[#8f3550] px-4 py-1 text-xs font-semibold text-white shadow-md">
          ★ Được chọn nhiều
        </span>
      )}
      <h3 className={`${display.className} text-2xl font-semibold text-[#3f1a2a]`}>{name}</h3>
      <div className="mt-3 flex items-baseline gap-1">
        <span className={`${display.className} text-5xl font-semibold lining-nums ${highlight ? "lp-shimmer" : "text-[#3f1a2a]"}`}>{price}</span>
        <span className="text-stone-500">/ đám cưới</span>
      </div>
      <ul className="mt-7 flex-1 space-y-3 text-sm text-stone-700">
        {features.map((f) => (
          <li key={f} className="flex gap-3">
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] ${
                highlight ? "bg-[#c2566f] text-white" : "bg-[#fbeff1] text-[#c2566f]"
              }`}
            >
              ✓
            </span>
            {f}
          </li>
        ))}
      </ul>
      <Link href="/dang-ky" className={`mt-9 justify-center ${highlight ? "lp-btn" : "lp-btn-ghost"}`}>
        {highlight ? "Bắt đầu, nâng cấp khi cần" : "Dùng miễn phí"}
      </Link>
    </div>
  );
}

/* ---------------- Biểu tượng ---------------- */

function HeartIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}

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
