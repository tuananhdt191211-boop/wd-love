import type { Metadata } from "next";
import Link from "next/link";
import { PushSettings } from "@/components/pwa/PushSettings";
import { userAvatarUrl } from "@/lib/avatar";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { vapidKeys } from "@/lib/push";
import { AccountForm } from "./AccountForm";
import { AvatarUploader } from "./AvatarUploader";
import { Icon } from "@/components/MenuIcon";

export const metadata: Metadata = { title: "Tài khoản" };

export default async function AccountPage() {
  const user = await requireUser();
  const [studio, push, keys] = await Promise.all([
    db.creatorProfile.findUnique({ where: { userId: user.id }, select: { username: true, isPublic: true } }),
    db.user.findUnique({
      where: { id: user.id },
      select: { pushOff: true, pushSubs: { orderBy: { createdAt: "desc" }, select: { id: true, device: true, createdAt: true } } },
    }),
    vapidKeys(),
  ]);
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
        {studio && (
          <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-stone-600">
            Ảnh này cũng là ảnh đại diện{" "}
            <Link href={`/studio/${studio.username}`} className="font-semibold text-rose-600 hover:underline">
              Studio của bạn
            </Link>
            : đổi ở đây hay ở Studio thì cả hai nơi cùng đổi.
          </p>
        )}
      </section>

      <section id="thong-bao" className="scroll-mt-24 rounded-3xl border border-stone-200 bg-white/80 p-6 shadow-sm">
        <h2 className="font-bold text-stone-900"><Icon name="bell" /> Thông báo trên điện thoại</h2>
        <p className="mb-4 mt-1 text-sm text-stone-500">Lịch chụp sắp tới, người theo dõi mới, lượt thích, bình luận và tác phẩm mới của Studio bạn theo dõi.</p>
        <PushSettings
          publicKey={keys.publicKey}
          off={push?.pushOff ?? []}
          devices={(push?.pushSubs ?? []).map((d) => ({
            id: d.id,
            device: d.device,
            since: d.createdAt.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }),
          }))}
        />
      </section>

      <section className="rounded-3xl border border-stone-200 bg-white/80 p-6 shadow-sm">
        <h2 className="mb-4 font-bold text-stone-900">Thông tin</h2>
        <AccountForm name={user.name ?? ""} email={user.email} />
      </section>
    </div>
  );
}
