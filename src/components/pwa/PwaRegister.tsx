"use client";

import { useEffect } from "react";
import { listenForInstall } from "./install";

/** Đăng ký service worker (chỉ bản production, để lúc lập trình không dính bộ nhớ cũ) và lắng nghe sự kiện cài app */
export function PwaRegister() {
  useEffect(() => {
    listenForInstall();
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
