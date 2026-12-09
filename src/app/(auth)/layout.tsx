/* eslint-disable @next/next/no-img-element -- ảnh tĩnh đã nén sẵn trong public/mau */
import type { CSSProperties } from "react";
import { Backdrop, Flower, HeartIcon, Logo, display, script } from "@/components/site/Brand";
import { TEMPLATES } from "@/templates";

/**
 * Đăng nhập / đăng ký: màn hình chia đôi. Bên trái ảnh cưới thật (public/mau, Unsplash License) zoom chậm,
 * hoa thật nở ở góc và các thẻ nổi; bên phải form trên nền kính mờ. Điện thoại chỉ thấy phần form.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="lx-theme relative isolate grid flex-1 lg:min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* ---- Ảnh ---- */}
      <aside className="relative hidden overflow-hidden bg-[#2a1019] lg:block" aria-hidden>
        <img src="/mau/white-lg.webp" alt="" className="ui-ken-burns absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#2a1019]/90 via-[#3f1a2a]/35 to-[#3f1a2a]/10" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgb(228_139_160/0.35),transparent_60%)]" />

        <Flower name="peony-blush" className="-right-10 -top-8 w-56 rotate-12" delay={0.4} />
        <Flower name="rose-cream" className="-left-8 bottom-40 w-40 -rotate-12" delay={0.7} />

        {/* Thẻ nổi */}
        <div className="ui-chip-in absolute left-10 top-28 flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-xl backdrop-blur" style={{ "--d": "0.9s" } as CSSProperties}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">✓</span>
          <div className="text-sm">
            <p className="font-semibold text-stone-800">Lan Anh sẽ tham dự</p>
            <p className="text-xs text-stone-500">+2 người đi cùng · vừa xong</p>
          </div>
        </div>
        <div className="ui-chip-in absolute right-12 top-[42%] flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-[#8f3550] shadow-xl backdrop-blur" style={{ "--d": "1.2s" } as CSSProperties}>
          <HeartIcon className="ui-heartbeat h-4 w-4 text-[#c2566f]" /> 128 lời chúc
        </div>

        <div className="absolute inset-x-0 bottom-0 p-12 text-white">
          <p className={`${script.className} ui-in text-5xl leading-tight`} style={{ "--d": "0.3s" } as CSSProperties}>
            Ngày vui của hai bạn
          </p>
          <p className={`${display.className} ui-in mt-3 max-w-md text-xl italic text-white/85`} style={{ "--d": "0.45s" } as CSSProperties}>
            bắt đầu từ một tấm thiệp thật đẹp.
          </p>
          <div className="ui-in mt-8 flex gap-8 text-sm text-white/70" style={{ "--d": "0.6s" } as CSSProperties}>
            <p>
              <b className={`${display.className} block text-3xl font-semibold text-white`}>{TEMPLATES.length}</b>mẫu thiệp
            </p>
            <p>
              <b className={`${display.className} block text-3xl font-semibold text-white`}>0đ</b>để bắt đầu
            </p>
            <p>
              <b className={`${display.className} block text-3xl font-semibold text-white`}>5 phút</b>là xong
            </p>
          </div>
        </div>
      </aside>

      {/* ---- Form ---- */}
      <section className="relative isolate flex flex-col items-center justify-center overflow-hidden px-5 py-14">
        <Backdrop petals />
        <div className="ui-in" style={{ "--d": "0s" } as CSSProperties}>
          <Logo size="lg" light />
        </div>
        <div className="card ui-in ui-glow relative mt-8 w-full max-w-md p-8" style={{ "--d": "0.12s" } as CSSProperties}>
          {children}
        </div>
      </section>
    </main>
  );
}
