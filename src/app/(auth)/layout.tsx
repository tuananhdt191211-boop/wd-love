import { AuthShell } from "@/components/site/AuthShell";

/** Đăng nhập / đăng ký; bản tiếng Anh: src/app/en/(auth) */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return <AuthShell lang="vi">{children}</AuthShell>;
}
