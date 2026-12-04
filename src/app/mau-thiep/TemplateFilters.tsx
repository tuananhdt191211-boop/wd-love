"use client";

import { useState } from "react";

type Option = { value: string; label: string; count: number };

/**
 * Bộ lọc mẫu thiệp. Lưới thẻ do server render sẵn (data-cat / data-open / data-plan trên mỗi <li>);
 * component này chỉ sinh một luật CSS ẩn các thẻ không khớp, nên trang vẫn tĩnh và không phải gửi dữ liệu mẫu xuống client.
 */
export function TemplateFilters({ categories, openings, total }: { categories: Option[]; openings: Option[]; total: number }) {
  const [cat, setCat] = useState("");
  const [open, setOpen] = useState("");
  const [plan, setPlan] = useState("");

  const rules = [
    cat && `[data-cat]:not([data-cat="${cat}"])`,
    open && `[data-open]:not([data-open="${open}"])`,
    plan && `[data-plan]:not([data-plan="${plan}"])`,
  ].filter(Boolean);
  const css = rules.length ? `.tpl-grid > :is(${rules.join(",")}){display:none}` : "";

  const chip = (active: boolean, label: string, onClick: () => void, key?: string) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition ${
        active ? "border-brand bg-brand text-white" : "border-stone-200 bg-white hover:border-brand/50"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="sticky top-0 z-10 -mx-5 mt-8 border-b border-stone-100 bg-white/90 px-5 py-3 backdrop-blur">
      {css && <style>{css}</style>}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {chip(!cat, `Tất cả (${total})`, () => setCat(""))}
        {categories.map((c) => chip(cat === c.value, `${c.label} (${c.count})`, () => setCat(c.value), c.value))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <select
          value={open}
          onChange={(e) => setOpen(e.target.value)}
          aria-label="Màn mở đầu"
          className="rounded-lg border border-stone-200 bg-white px-2 py-1.5"
        >
          <option value="">Mọi màn mở đầu</option>
          {openings.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label} ({o.count})
            </option>
          ))}
        </select>
        {chip(plan === "free", "Miễn phí", () => setPlan(plan === "free" ? "" : "free"))}
        {chip(plan === "premium", "★ Premium", () => setPlan(plan === "premium" ? "" : "premium"))}
      </div>
    </div>
  );
}
