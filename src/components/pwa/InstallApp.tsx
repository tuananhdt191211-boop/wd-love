"use client";

import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { SITE_NAME } from "@/lib/site";
import { promptInstall, useInstallState } from "./install";
import { Icon } from "@/components/MenuIcon";

/**
 * Nút "Cài app trên điện thoại". Android/Chrome: mở hộp cài của trình duyệt.
 * iPhone/iPad: mở khung hướng dẫn 3 bước (Apple không cho web tự hiện hộp cài).
 * Đang mở trong app rồi thì không hiện gì.
 */
/** Cài một "app" khác app chính (vd album của studio): tên và biểu tượng hiện trong hướng dẫn */
export type InstallBrand = { name: string; icon: string; note: string };

export function InstallApp({ render, brand }: { render: (open: () => void, label: string) => ReactNode; brand?: InstallBrand }) {
  const state = useInstallState();
  const [guide, setGuide] = useState(false);
  if (state === "installed" || state === "server") return null;

  const open = async () => {
    if (state === "prompt" && (await promptInstall())) return;
    setGuide(true);
  };
  return (
    <>
      {render(open, state === "prompt" ? "Cài app trên điện thoại" : "Cài app lên màn hình chính")}
      {guide && createPortal(<Guide ios={state === "ios"} brand={brand} onClose={() => setGuide(false)} />, document.body)}
    </>
  );
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-orange-400 text-sm font-bold text-white">{n}</span>
      <span className="pt-0.5 text-[15px] leading-relaxed text-stone-700">{children}</span>
    </li>
  );
}

/** Biểu tượng nút Chia sẻ của Safari (ô vuông có mũi tên lên) */
function ShareIcon() {
  return (
    <svg viewBox="0 0 24 24" className="mx-0.5 inline h-5 w-5 -translate-y-0.5 text-sky-600" aria-label="Chia sẻ">
      <path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function Guide({ ios, brand, onClose }: { ios: boolean; brand?: InstallBrand; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-stone-900/50 p-3 backdrop-blur-sm sm:items-center" onClick={onClose} role="dialog" aria-modal="true" aria-label="Cách cài app">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl [animation:am-in_.2s_ease-out]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- biểu tượng app tĩnh */}
          <img src={brand?.icon ?? "/app/icon-192.png"} alt="" className="h-12 w-12 rounded-2xl object-cover shadow-md" />
          <div>
            <p className="font-semibold text-stone-900">Cài {brand?.name ?? SITE_NAME} lên điện thoại</p>
            <p className="text-xs text-stone-500">Miễn phí, không cần tải từ cửa hàng ứng dụng</p>
          </div>
        </div>
        {ios ? (
          <ol className="mt-5 space-y-3">
            <Step n={1}>
              Mở trang này bằng <b>Safari</b> (hoặc Chrome từ iOS 16.4).
            </Step>
            <Step n={2}>
              Bấm nút <b>Chia sẻ</b> <ShareIcon /> ở thanh dưới cùng (iPad: góc trên bên phải).
            </Step>
            <Step n={3}>
              Kéo xuống, chọn <b>“Thêm vào MH chính”</b> rồi bấm <b>Thêm</b>.
            </Step>
          </ol>
        ) : (
          <ol className="mt-5 space-y-3">
            <Step n={1}>
              Mở trang này bằng <b>Chrome</b>, <b>Edge</b> hoặc <b>Samsung Internet</b>.
            </Step>
            <Step n={2}>
              Bấm nút menu <b>⋮</b> ở góc trên bên phải.
            </Step>
            <Step n={3}>
              Chọn <b>“Cài đặt ứng dụng”</b> hoặc <b>“Thêm vào màn hình chính”</b>.
            </Step>
          </ol>
        )}
        <p className="mt-5 rounded-2xl bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-800">
          {brand?.note ?? `Biểu tượng ${SITE_NAME} sẽ nằm trên màn hình chính, mở ra toàn màn hình như app thật. Web cập nhật là app cập nhật theo.`}
        </p>
        <button type="button" onClick={onClose} className="btn-primary mt-5 w-full py-3">
          Đã hiểu
        </button>
      </div>
    </div>
  );
}

/** Liên kết "📲 Cài app" dạng chữ (chân trang); dùng được trong server component */
export function InstallLink({ className = "" }: { className?: string }) {
  return (
    <InstallApp
      render={(open) => (
        <button type="button" onClick={open} className={className}>
          <Icon name="install" /> Cài app
        </button>
      )}
    />
  );
}
