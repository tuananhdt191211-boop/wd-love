import type { Metadata } from "next";
import Link from "next/link";
import { userAvatarUrl } from "@/lib/avatar";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { AccountForm } from "./AccountForm";
import { AvatarUploader } from "./AvatarUploader";

export const metadata: Metadata = { title: "Tài khoản" };

export default async function AccountPage() {
  const user = await requireUser();
  const studio = await db.creatorProfile.findUnique({ where: { userId: user.id }, select: { username: true, isPublic: true } });
  const name = user.name ?? user.email;
  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <div>
        <p className="br-eyebrow">Tài khoản</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-stone-900">Hồ sơ của bạn</h1>
        <p className="mt-2 text-stone-500">Ảnh và tên này hiện ở bình luận trong Cộng đồng, Blog, Studio và ở góc trên khu quản lý.</p>
      </div>

      <section className="rounded-3xl border border-stone-200 bg-white/80 p-6 shadow-sm">
        <h2 className="mb-4 font-bold text-stone-900">Ảnh đại diện</h2>
        <AvatarUploader url={userAvatarUrl(user.avatarKey)} name={name} />
        {studio?.isPublic && (
          <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-stone-600">
            Bạn có Studio công khai, nên bình luận sẽ dùng ảnh đại diện của Studio.{" "}
            <Link href="/quan-ly/studio?tab=ho-so" className="font-semibold text-rose-600 hover:underline">
              Đổi ảnh Studio
            </Link>
          </p>
        )}
      </section>

      <section className="rounded-3xl border border-stone-200 bg-white/80 p-6 shadow-sm">
        <h2 className="mb-4 font-bold text-stone-900">Thông tin</h2>
        <AccountForm name={user.name ?? ""} email={user.email} />
      </section>
    </div>
  );
}
