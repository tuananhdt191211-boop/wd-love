import type { Metadata, Viewport } from "next";
import { PwaRegister } from "@/components/pwa/PwaRegister";
import { SITE_NAME } from "@/lib/site";
import { beVietnam } from "./landing-fonts";
import "./globals.css";
import "./site.css";
import "./bright-theme.css";

export const metadata: Metadata = {
  title: { default: `${SITE_NAME} – Tạo thiệp cưới online`, template: `%s | ${SITE_NAME}` },
  description: "Tạo thiệp cưới online đẹp từ mẫu có sẵn, lưu album ảnh cưới và chiếu slide tại tiệc cưới.",
  applicationName: SITE_NAME,
  // iPhone: "Thêm vào MH chính" mở toàn màn hình với tên ngắn này
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#f43f5e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${beVietnam.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
