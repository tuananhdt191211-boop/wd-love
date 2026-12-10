"use client";

import { useState } from "react";
import type { Plan } from "@/generated/prisma/enums";
import { FieldErrors } from "@/components/ui";
import { PLANS } from "@/lib/plans";
import { CATEGORY_LABEL, OPENING_LABEL, TEMPLATES, categoryLabel, categoryOf, openingLabel, type Category } from "@/templates";
import { useSiteLang, useTr } from "@/components/useSiteLang";
import { TemplateThumb } from "@/templates/TemplateThumb";
import { Icon } from "@/components/MenuIcon";

/**
 * Bước "Chọn mẫu" của form thiệp. Render radio name="templateId" (không điều khiển, defaultChecked):
 * form cha đọc giá trị qua FormData và tự bắt sự kiện change (nổi bọt) để làm mới khung xem trước.
 * Giữ nguyên props và name="templateId" khi đổi giao diện bên trong.
 *
 * Bộ lọc chỉ ẩn bằng CSS: mọi radio luôn được render, nên mẫu đang chọn vẫn nằm trong FormData
 * kể cả khi bị lọc khuất.
 */
const PAGE = 24;
const CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[];

function norm(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase();
}

export function TemplatePicker({
  value,
  plan,
  errors,
}: {
  value: string;
  plan: Plan;
  errors?: string[];
}) {
  const limits = PLANS[plan];
  const [cat, setCat] = useState<Category | "all" | "free">("all");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const tr = useTr();
  const ui = useSiteLang();

  const query = norm(q.trim());
  const matches = (t: (typeof TEMPLATES)[number]) =>
    (cat === "all" || (cat === "free" ? !t.premium : categoryOf(t) === cat)) &&
    (!query || norm(`${t.name} ${t.description} ${OPENING_LABEL[t.opening]} ${openingLabel(t.opening, "en")}`).includes(query));

  const matched = TEMPLATES.filter(matches);
  const total = matched.length;
  const visibleIds = new Set(matched.slice(0, limit).map((t) => t.id));

  const chip = (key: typeof cat, label: string) => (
    <button
      key={key}
      type="button"
      onClick={() => {
        setCat(key);
        setLimit(PAGE);
      }}
      className={`shrink-0 rounded-full border px-3 py-1 text-xs transition ${
        cat === key ? "border-brand bg-brand text-white" : "border-stone-200 bg-white hover:border-brand/50"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div>
      <div className="mb-3 space-y-2">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setLimit(PAGE);
          }}
          // không có name: không lọt vào FormData của form thiệp
          placeholder={tr(`Tìm trong ${TEMPLATES.length} mẫu: hoa hồng, sen, tối giản…`, `Search ${TEMPLATES.length} templates: rose, lotus, minimal…`)}
          className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm outline-none focus:border-brand"
        />
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {chip("all", tr("Tất cả", "All"))}
          {chip("free", tr("Miễn phí", "Free"))}
          {CATEGORIES.map((c) => chip(c, categoryLabel(c, ui)))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {TEMPLATES.map((t) => {
          const locked = t.premium && !limits.premiumTemplates;
          const visible = visibleIds.has(t.id);
          return (
            <label key={t.id} className={`${visible ? "block" : "hidden"} ${locked ? "cursor-not-allowed" : "cursor-pointer"}`}>
              <input
                type="radio"
                name="templateId"
                value={t.id}
                defaultChecked={value === t.id}
                disabled={locked}
                className="peer sr-only"
              />
              <div
                className={`relative overflow-hidden rounded-xl border-2 border-stone-200 transition peer-checked:border-brand peer-checked:ring-2 peer-checked:ring-brand/30 peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40 ${locked ? "opacity-55" : ""}`}
              >
                {visible && <TemplateThumb template={t} />}
                {!visible && <div className="aspect-[3/4]" />}
                {t.premium && (
                  <span className="absolute right-1 top-1 flex h-5 items-center rounded-full bg-white/90 px-1.5 text-[11px] text-stone-700" title="Premium">
                    {locked ? <Icon name="lock" /> : <Icon name="star" />}
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center justify-between text-xs">
                <span className="truncate font-semibold">{t.name}</span>
                <a
                  href={`${ui === "en" ? "/en" : ""}/mau-thiep/${t.id}`}
                  target="_blank"
                  rel="noopener"
                  className="shrink-0 text-brand hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  {tr("Xem", "View")}
                </a>
              </div>
              <p className="truncate text-[11px] text-stone-500">{openingLabel(t.opening, ui)}</p>
            </label>
          );
        })}
      </div>

      {total === 0 && <p className="py-6 text-center text-sm text-stone-500">{tr("Không tìm thấy mẫu phù hợp.", "No matching templates.")}</p>}
      {total > limit && (
        <button
          type="button"
          onClick={() => setLimit((l) => l + PAGE)}
          className="mt-4 w-full rounded-lg border border-stone-200 py-2 text-sm hover:border-brand hover:text-brand"
        >
          {tr("Xem thêm mẫu", "More templates")} ({total - limit})
        </button>
      )}
      <FieldErrors errors={errors} />
      {!limits.premiumTemplates && (
        <p className="mt-2 text-xs text-stone-500"><Icon name="lock" /> {tr(`Mẫu Premium mở khóa khi nâng cấp gói ${PLANS.PREMIUM.label}.`, `Premium templates unlock when you upgrade to ${PLANS.PREMIUM.label}.`)}</p>
      )}
    </div>
  );
}
