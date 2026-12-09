"use client";

import { useSyncExternalStore, useState } from "react";
import { SITE_NAME } from "@/lib/site";
import { InstallApp } from "./InstallApp";

const KEY = "pwa-banner-closed";

/** Dải mời cài app ở đầu khu quản lý, chỉ trên điện thoại; tắt một lần là không hiện lại */
export function InstallBanner() {
  const closedStored = useSyncExternalStore(
    () => () => {},
    () => localStorage.getItem(KEY) === "1",
    () => true,
  );
  const [closed, setClosed] = useState(false);
  if (closedStored || closed) return null;
  return (
    <InstallApp
      render={(open) => (
        <div className="mb-6 flex items-center gap-3 rounded-2xl bg-white/90 p-3 shadow-sm ring-1 ring-rose-100 md:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- biểu tượng app tĩnh */}
          <img src="/app/icon-192.png" alt="" className="h-11 w-11 shrink-0 rounded-xl shadow" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-sm font-semibold text-stone-900">Cài app {SITE_NAME}</p>
            <p className="text-xs text-stone-500">Mở nhanh từ màn hình chính, miễn phí</p>
          </div>
          <button type="button" onClick={open} className="btn-primary shrink-0 px-4 py-2 text-sm">
            Cài
          </button>
          <button
            type="button"
            aria-label="Đóng"
            onClick={() => {
              localStorage.setItem(KEY, "1");
              setClosed(true);
            }}
            className="shrink-0 rounded-full px-2 py-1 text-lg leading-none text-stone-400 hover:bg-stone-100"
          >
            ×
          </button>
        </div>
      )}
    />
  );
}
