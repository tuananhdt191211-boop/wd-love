import type { Metadata } from "next";
import { Suspense } from "react";
import { RedirectIfSignedIn } from "@/components/RedirectIfSignedIn";
import { SITE_NAME } from "@/lib/site";
import { AdminLoginForm } from "./AdminLoginForm";

export const metadata: Metadata = { title: "Đăng nhập quản trị", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-stone-950 px-6 py-16">
      {/* Admin đã đăng nhập thì vào thẳng /admin */}
      <Suspense>
        <RedirectIfSignedIn area="admin" />
      </Suspense>
      <div className="w-full max-w-sm">
        <p className="text-center text-sm font-semibold uppercase tracking-[0.3em] text-stone-400">{SITE_NAME}</p>
        <h1 className="mt-2 text-center text-2xl font-bold text-white">Khu quản trị</h1>
        <div className="mt-8 rounded-2xl bg-white p-6 shadow-xl">
          <AdminLoginForm />
        </div>
        <p className="mt-6 text-center text-xs text-stone-500">
          Tài khoản quản trị được tạo trên server bằng lệnh <code>npm run admin:create</code>.
        </p>
      </div>
    </main>
  );
}
