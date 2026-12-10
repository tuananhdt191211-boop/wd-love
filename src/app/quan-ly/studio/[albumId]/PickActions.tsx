"use client";

import { useTransition } from "react";
import { clearStudioPicks, reopenStudioPicks } from "@/app/actions/studio";

/** Chủ album: mở lại cho khách sửa lựa chọn đã chốt, hoặc xóa hẳn lựa chọn của khách đó */
export function PickGuestActions({ albumId, visitorId, submitted, name }: { albumId: string; visitorId: string; submitted: boolean; name: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
      {submitted && (
        <button
          type="button"
          disabled={pending}
          onClick={() => confirm(`Mở lại để ${name} chọn/sửa ảnh? Khách sẽ phải bấm Gửi lựa chọn lần nữa.`) && start(() => reopenStudioPicks(albumId, visitorId))}
          className="text-sky-700 hover:underline"
        >
          ↺ Mở lại cho khách sửa
        </button>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() => confirm(`Xóa toàn bộ ảnh ${name} đã chọn? Không khôi phục được.`) && start(() => clearStudioPicks(albumId, visitorId))}
        className="text-stone-500 hover:text-red-600"
      >
        Xóa lựa chọn
      </button>
    </div>
  );
}
