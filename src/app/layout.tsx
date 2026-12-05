import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { SITE_NAME } from "@/lib/site";
import "./globals.css";
import "./site.css";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["300", "400", "600", "700"],
});

export const metadata: Metadata = {
  title: { default: `${SITE_NAME} – Tạo thiệp cưới online`, template: `%s | ${SITE_NAME}` },
  description: "Tạo thiệp cưới online đẹp từ mẫu có sẵn, lưu album ảnh cưới và chiếu slide tại tiệc cưới.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${beVietnam.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
