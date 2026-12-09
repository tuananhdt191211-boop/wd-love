/* eslint-disable @next/next/no-img-element -- ảnh hoa tĩnh đã nén sẵn trong public/hoa */
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { display, script } from "@/app/landing-fonts";
import { HeaderAccount } from "@/components/HeaderAccount";
import { SITE_NAME } from "@/lib/site";

/**
 * Các mảnh giao diện dùng chung cho mọi trang không phải thiệp: logo, header, nền trang trí, phần mở đầu trang, footer.
 * Kiểu dáng nằm trong src/app/site.css (lớp ui-*), cùng bảng màu với trang chủ.
 */

export function HeartIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.6.8-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}

export function Logo({ href = "/", light = false, size = "md" }: { href?: string; light?: boolean; size?: "md" | "lg" }) {
  return (
    // Không prefetch trang chủ: prefetch kéo theo ảnh lớn, ảnh hoa và font của trang chủ vào mọi trang có logo
    <Link href={href} prefetch={false} className="flex items-center gap-2">
      <span
        className={`ui-logo-mark flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br shadow-md ${
          // Nền tối (Dark Luxe): dấu logo vàng champagne
          light ? "from-[#f1dcaa] to-[#9a7a45] text-[#1a140c]" : "from-[#e48ba0] to-[#8f3550] text-white"
        }`}
      >
        <HeartIcon className="h-4 w-4" />
      </span>
      <span
        className={`${script.className} whitespace-nowrap leading-none ${size === "lg" ? "text-4xl" : "text-[26px] sm:text-3xl"} ${
          light ? "text-[#f3e6cc]" : "text-[#8f3550]"
        }`}
      >
        {SITE_NAME}
      </span>
    </Link>
  );
}

type Section = "mau-thiep" | "khoanh-khac" | "kham-pha" | "cong-dong" | "blog";

/** Header các trang công khai: trong suốt ở đầu trang, mờ kính khi cuộn, có thanh tiến độ cuộn */
export function SiteHeader({ active }: { active?: Section }) {
  const links: [string, string, Section | null][] = [
    ["/mau-thiep", "Mẫu thiệp", "mau-thiep"],
    ["/khoanh-khac", "Khoảnh khắc", "khoanh-khac"],
    ["/kham-pha", "Khám phá", "kham-pha"],
    ["/cong-dong", "Cộng đồng", "cong-dong"],
    ["/blog", "Blog", "blog"],
    ["/#bang-gia", "Bảng giá", null],
  ];
  return (
    <header className="ui-header sticky top-0 z-40">
      <div className="mx-auto flex h-[64px] w-full max-w-6xl items-center justify-between gap-4 px-5">
        <Logo light />
        <nav className="ui-nav hidden items-center gap-7 text-sm font-semibold md:flex">
          {links.map(([href, label, key]) => (
            <Link key={href} href={href} aria-current={key && key === active ? "page" : undefined} prefetch={false}>
              {label}
            </Link>
          ))}
        </nav>
        <HeaderAccount />
      </div>
      {/* Điện thoại: menu thành một hàng cuộn ngang dưới logo */}
      <nav className="ui-nav flex gap-6 overflow-x-auto border-t border-[rgb(201_169_110/0.14)] bg-[rgb(13_11_9/0.85)] px-5 py-2.5 text-[13px] font-semibold [scrollbar-width:none] md:hidden">
        {links.map(([href, label, key]) => (
          <Link key={href} href={href} aria-current={key && key === active ? "page" : undefined} prefetch={false} className="shrink-0">
            {label}
          </Link>
        ))}
      </nav>
      <span className="ui-progress" aria-hidden />
    </header>
  );
}

/** Cánh hoa rơi: vị trí cố định để HTML tĩnh giống nhau mỗi lần render */
const PETALS = [
  [6, 13, 14, 0, 40],
  [18, 10, 18, 4, -30],
  [31, 15, 16, 8, 60],
  [45, 9, 20, 2, -50],
  [58, 12, 15, 11, 30],
  [70, 11, 19, 6, -40],
  [82, 14, 17, 1, 50],
  [93, 10, 21, 9, -20],
].map(([x, s, t, d, dx]) => ({ "--x": `${x}%`, "--s": `${s}px`, "--t": `${t}s`, "--d": `-${d}s`, "--dx": `${dx}px` }) as CSSProperties);

/** Nền trang trí: các quầng màu trôi chậm, lưới chấm mờ, tùy chọn cánh hoa rơi */
export function Backdrop({ petals = false, fixed = false }: { petals?: boolean; fixed?: boolean }) {
  return (
    <div className="ui-backdrop" style={fixed ? { position: "fixed" } : undefined} aria-hidden>
      <span className="ui-blob left-[-8%] top-[-12%] h-[420px] w-[420px] bg-[#7a2232]" />
      <span className="ui-blob right-[-6%] top-[6%] h-[360px] w-[360px] bg-[#c9a96e]" style={{ animationDelay: "-6s" }} />
      <span className="ui-blob bottom-[-20%] left-[35%] h-[340px] w-[340px] bg-[#5a2a3a]" style={{ animationDelay: "-12s" }} />
      <span className="ui-dots" />
      {petals && PETALS.map((style, i) => <span key={i} className="ui-petal" style={style} />)}
    </div>
  );
}

/** Hoa thật cắt nền (public/hoa) đặt trang trí, nở ra rồi đung đưa */
export function Flower({ name, className = "", delay = 0.3 }: { name: string; className?: string; delay?: number }) {
  return (
    <img
      src={`/hoa/${name}.webp`}
      alt=""
      aria-hidden
      loading="lazy"
      className={`ui-flower pointer-events-none absolute select-none ${className}`}
      style={{ "--d": `${delay}s` } as CSSProperties}
    />
  );
}

/** Phần mở đầu trang: dòng nhỏ, tiêu đề có chữ viết tay ánh kim, mô tả */
export function PageIntro({
  eyebrow,
  title,
  accent,
  children,
  align = "center",
  className = "",
}: {
  eyebrow: string;
  title: ReactNode;
  accent?: string;
  children?: ReactNode;
  align?: "center" | "left";
  className?: string;
}) {
  const center = align === "center";
  return (
    <div className={`${center ? "text-center" : ""} ${className}`}>
      <p className="ui-in ui-eyebrow" style={{ "--d": "0.05s" } as CSSProperties}>
        {eyebrow}
      </p>
      <h1 className={`${display.className} ui-in mt-4 text-[2.4rem] font-semibold leading-[1.1] text-[#3f1a2a] sm:text-5xl`} style={{ "--d": "0.15s" } as CSSProperties}>
        {title}
        {accent && (
          <>
            {" "}
            <span className="relative inline-block">
              <span className={`${script.className} ui-shimmer px-1 text-[3.1rem] font-normal leading-[1.2] sm:text-[4.2rem]`}>{accent}</span>
              <svg viewBox="0 0 400 24" preserveAspectRatio="none" className="ui-underline absolute -bottom-1 left-0 h-4 w-full" aria-hidden>
                <path d="M4 16 C 90 4, 180 22, 260 10 S 370 6, 396 14" fill="none" stroke="#c9a36a" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </span>
          </>
        )}
      </h1>
      {children && (
        <div className={`ui-in mt-5 text-lg leading-relaxed text-stone-600 ${center ? "mx-auto max-w-2xl" : "max-w-2xl"}`} style={{ "--d": "0.3s" } as CSSProperties}>
          {children}
        </div>
      )}
    </div>
  );
}

const FOOTER_LINKS: [string, string][] = [
  ["/mau-thiep", "Mẫu thiệp"],
  ["/khoanh-khac", "Khoảnh khắc"],
  ["/kham-pha", "Khám phá"],
  ["/cong-dong", "Cộng đồng"],
  ["/blog", "Blog"],
  ["/#bang-gia", "Bảng giá"],
  ["/dang-ky", "Tạo thiệp miễn phí"],
  ["/chinh-sach-quyen-rieng-tu", "Quyền riêng tư"],
];

/** Chân trang Dark Luxe: đường kẻ vàng mảnh, logo, liên kết, dòng ký tên */
export function SiteFooter() {
  return (
    <footer className="relative mt-auto border-t border-[rgb(201_169_110/0.18)] bg-[#0a0807] py-12 text-sm text-[#a79c8b]">
      <span className="absolute inset-x-0 top-0 mx-auto h-px max-w-md bg-gradient-to-r from-transparent via-[#c9a96e] to-transparent" aria-hidden />
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-5 md:flex-row">
        <Logo light />
        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
          {FOOTER_LINKS.map(([href, label]) => (
            <Link key={href} href={href} prefetch={false} className="transition hover:text-[#f1dcaa]">
              {label}
            </Link>
          ))}
        </nav>
        <p className="flex items-center gap-1.5">
          Làm với <HeartIcon className="ui-heartbeat h-3.5 w-3.5 text-[#c9a96e]" /> cho những ngày vui
        </p>
      </div>
    </footer>
  );
}

export { display, script };
