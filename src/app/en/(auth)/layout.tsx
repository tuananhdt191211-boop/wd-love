import { AuthShell } from "@/components/site/AuthShell";

export default function EnglishAuthLayout({ children }: LayoutProps<"/en">) {
  return <AuthShell lang="en">{children}</AuthShell>;
}
