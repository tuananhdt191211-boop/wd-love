"use client";

import { useTransition } from "react";
import { deleteVendor } from "@/app/actions/vendors";

export function DeleteVendorButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!confirm("Xóa hẳn trang dịch vụ này cùng ảnh? Không khôi phục được.")) return;
        start(() => deleteVendor(id));
      }}
      className="text-sm font-semibold text-stone-500 transition hover:text-red-600 disabled:opacity-50"
    >
      {pending ? "Đang xóa…" : "Xóa"}
    </button>
  );
}
