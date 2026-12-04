import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <Link href="/" className="mb-8 text-2xl font-bold text-brand">
        {SITE_NAME}
      </Link>
      <div className="card w-full max-w-sm">{children}</div>
    </main>
  );
}
