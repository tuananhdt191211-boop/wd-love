"use client";

import { useState } from "react";
import { searchKey } from "./search";

type Option = { value: string; label: string; count: number };

/**
 * Bộ lọc mẫu thiệp. Lưới thẻ do server render sẵn (data-cat / data-open / data-plan / data-q trên mỗi <li>);
 * component này chỉ sinh một luật CSS ẩn các thẻ không khớp, nên trang vẫn tĩnh và không phải gửi dữ liệu mẫu xuống client.
 * Tìm kiếm không phân biệt dấu: data-q và từ khóa đều qua searchKey.
 */
export function TemplateFilters({ categories, openings, total }: { categories: Option[]; openings: Option[]; total: number }) {
  const [cat, setCat] = useState("");
  const [open, setOpen] = useState("");
  const [plan, setPlan] = useState("");
  const [q, setQ] = useState("");

  const words = searchKey(q).split(" ").filter(Boolean);
  const rules = [
    cat && `[data-cat]:not([data-cat="${cat}"])`,
    open && `[data-open]:not([data-open="${open}"])`,
    plan && `[data-plan]:not([data-plan="${plan}"])`,
    ...words.map((w) => `[data-q]:not([data-q*="${w}"])`),
  ].filter(Boolean);
  const css = rules.length ? `.tpl-grid > :is(${rules.join(",")}){display:none}` : "";

  const chip = (active: boolean, label: string, count: number | null, onClick: () => void, key?: string) => (
    <button key={key} type="button" onClick={onClick} aria-pressed={active} className="lx-chip">
      {label}
      {count !== null && <span className="lx-count">{count}</span>}
    </button>
  );

  return (
    <div className="lx-filters under-header sticky top-[64px] z-30 py-2.5 sm:py-3.5">
      {css && <style>{css}</style>}
      <div className="mx-auto max-w-7xl px-5">
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {chip(!cat, "Tất cả", total, () => setCat(""))}
          {categories.map((c) => chip(cat === c.value, c.label, c.count, () => setCat(c.value), c.value))}
        </div>
        {/* Điện thoại: một hàng cuộn ngang để thanh lọc không chiếm nửa màn hình */}
        <div className="mt-2 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] sm:mt-2.5 sm:flex-wrap sm:overflow-visible">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm mẫu: hoa hồng, tạp chí, vé máy bay…"
            aria-label="Tìm mẫu thiệp"
            className="lx-field w-[12.5rem] shrink-0 sm:w-72"
          />
          <select value={open} onChange={(e) => setOpen(e.target.value)} aria-label="Màn mở đầu" className="lx-field max-w-[11rem] shrink-0 sm:max-w-none">
            <option value="">Mọi màn mở đầu</option>
            {openings.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label} ({o.count})
              </option>
            ))}
          </select>
          {chip(plan === "free", "Miễn phí", null, () => setPlan(plan === "free" ? "" : "free"))}
          {chip(plan === "premium", "✦ Premium", null, () => setPlan(plan === "premium" ? "" : "premium"))}
        </div>
      </div>
    </div>
  );
}
