import type { Metadata } from "next";
import { langAlternates } from "@/lib/site-lang";
import { Landing } from "./Landing";

export const metadata: Metadata = { alternates: langAlternates("/", "vi") };

/** Trang chủ giới thiệu (khách chưa đăng nhập); bản tiếng Anh: src/app/en/page.tsx */
export default function Home() {
  return <Landing lang="vi" />;
}
