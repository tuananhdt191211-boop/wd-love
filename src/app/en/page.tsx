import type { Metadata } from "next";
import { langAlternates } from "@/lib/site-lang";
import { Landing } from "../Landing";
import { landingCopy } from "../landing-copy";

const c = landingCopy("en");

export const metadata: Metadata = {
  title: { absolute: c.metaTitle },
  description: c.metaDescription,
  openGraph: { title: c.metaTitle, description: c.metaDescription, locale: "en_US" },
  alternates: langAlternates("/", "en"),
};

/** Trang chủ giới thiệu bằng tiếng Anh */
export default function EnglishHome() {
  return <Landing lang="en" />;
}
