"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toggleStudioFollow } from "@/app/actions/studio";

type Props = {
  profileId: string;
  username: string;
  initialFollowing: boolean;
  initialCount: number;
  loggedIn: boolean;
  isOwner?: boolean;
};

/** Nút Theo dõi / Đang theo dõi kèm số người theo dõi; khách chưa đăng nhập được đưa tới trang đăng nhập. */
export function FollowButton({ profileId, username, initialFollowing, initialCount, loggedIn, isOwner = false }: Props) {
  const [following, setFollowing] = useState(initialFollowing);
  const [count, setCount] = useState(initialCount);
  const [pending, start] = useTransition();

  if (isOwner) {
    return (
      <Link href="/quan-ly/studio" className="btn-secondary px-5 py-2 text-sm">
        Quản lý Studio
      </Link>
    );
  }

  if (!loggedIn) {
    return (
      <Link href={`/dang-nhap?next=${encodeURIComponent(`/studio/${username}`)}`} className="btn-primary px-5 py-2 text-sm">
        + Theo dõi
      </Link>
    );
  }

  const toggle = () => {
    const was = following;
    setFollowing(!was);
    setCount((c) => Math.max(0, c + (was ? -1 : 1)));
    start(async () => {
      try {
        const r = await toggleStudioFollow(profileId);
        if (r.following !== !was) {
          setFollowing(r.following);
          setCount((c) => Math.max(0, c + (r.following ? 1 : -1)));
        }
      } catch {
        setFollowing(was);
        setCount((c) => Math.max(0, c + (was ? 1 : -1)));
      }
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={following}
      className={`group ${following ? "btn-secondary" : "btn-primary"} px-5 py-2 text-sm`}
      title={`${count.toLocaleString("vi-VN")} người theo dõi`}
    >
      {following ? (
        <>
          <span className="group-hover:hidden">✓ Đang theo dõi</span>
          <span className="hidden group-hover:inline">Bỏ theo dõi</span>
        </>
      ) : (
        "+ Theo dõi"
      )}
    </button>
  );
}
