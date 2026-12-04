"use client";

import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import type { Plan } from "@/generated/prisma/enums";
import { Field, FieldErrors, FormMessage, SubmitButton, TextArea } from "@/components/ui";
import { PLANS } from "@/lib/plans";
import { BANKS } from "@/lib/vietqr";
import type { FormState } from "@/lib/validation";
import type { WeddingFormValues } from "@/lib/wedding-form";
import { TEMPLATES } from "@/templates";
import { TemplateThumb } from "@/templates/TemplateThumb";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  plan: Plan;
  defaults: WeddingFormValues;
  submitLabel: string;
};

export function WeddingForm({ action, plan, defaults: initial, submitLabel }: Props) {
  const [state, formAction] = useActionState(action, {});
  const v: WeddingFormValues = { ...initial, ...state.values };
  const e = state.errors ?? {};
  const limits = PLANS[plan];

  /** Ô nhập nối với giá trị mặc định và lỗi theo tên trường */
  const f = (name: keyof WeddingFormValues) => ({ name, defaultValue: v[name], errors: e[name] });

  return (
    <form action={formAction} className="space-y-10">
      <Group title="1. Chọn mẫu thiệp" hint="Đổi mẫu bất cứ lúc nào, thông tin đã nhập được giữ nguyên.">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {TEMPLATES.map((t) => {
            const locked = t.premium && !limits.premiumTemplates;
            return (
              <label key={t.id} className={`block ${locked ? "cursor-not-allowed" : "cursor-pointer"}`}>
                <input
                  type="radio"
                  name="templateId"
                  value={t.id}
                  defaultChecked={v.templateId === t.id}
                  disabled={locked}
                  className="peer sr-only"
                />
                <div
                  className={`relative overflow-hidden rounded-xl border-2 border-stone-200 transition peer-checked:border-brand peer-checked:ring-2 peer-checked:ring-brand/30 peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40 ${locked ? "opacity-55" : ""}`}
                >
                  <TemplateThumb template={t} />
                  {t.premium && (
                    <span className="absolute right-1 top-1 rounded-full bg-white/90 px-1.5 text-xs" title="Premium">
                      {locked ? "🔒" : "⭐"}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center justify-between text-xs">
                  <span className="font-semibold">{t.name}</span>
                  <a
                    href={`/mau-thiep/${t.id}`}
                    target="_blank"
                    rel="noopener"
                    className="text-brand hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Xem
                  </a>
                </div>
              </label>
            );
          })}
        </div>
        <FieldErrors errors={e.templateId} />
        {!limits.premiumTemplates && (
          <p className="mt-2 text-xs text-stone-500">🔒 Mẫu Premium mở khóa khi nâng cấp gói {PLANS.PREMIUM.label}.</p>
        )}
      </Group>

      <Group title="2. Cô dâu & chú rể">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tên chú rể *" required {...f("groomName")} />
          <Field label="Tên cô dâu *" required {...f("brideName")} />
        </div>
        <div className="mt-4">
          <TextArea
            label="Đôi lời về hai bạn"
            placeholder="Đi qua bao ngày tháng cùng nhau, cuối cùng tụi mình cũng chọn dừng chân ở bến đỗ mang tên gia đình…"
            hint="Hiện trong mục cô dâu & chú rể. Ảnh chân dung chọn ở phần Ảnh cưới."
            rows={3}
            {...f("coupleStory")}
          />
        </div>
      </Group>

      <Group title="3. Gia đình hai bên" hint="Không bắt buộc. Bỏ trống thì thiệp không hiện phần này.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <p className="text-sm font-semibold text-brand">Nhà trai</p>
            <Field label="Bố (Ông)" placeholder="Nguyễn Văn A" {...f("groomFather")} />
            <Field label="Mẹ (Bà)" placeholder="Trần Thị B" {...f("groomMother")} />
            <Field label="Địa chỉ" {...f("groomFamilyAddress")} />
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold text-brand">Nhà gái</p>
            <Field label="Bố (Ông)" {...f("brideFather")} />
            <Field label="Mẹ (Bà)" {...f("brideMother")} />
            <Field label="Địa chỉ" {...f("brideFamilyAddress")} />
          </div>
        </div>
      </Group>

      <Group title="4. Lễ cưới" hint="Ngày âm lịch được tự động tính và hiện trên thiệp.">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tên lễ" list="event-titles" placeholder="Lễ Thành Hôn" {...f("eventTitle")} />
            <Field label="Ngày giờ tổ chức *" type="datetime-local" required {...f("eventDate")} />
          </div>
          <datalist id="event-titles">
            {["Lễ Thành Hôn", "Lễ Vu Quy", "Tiệc Cưới", "Lễ Báo Hỷ", "Tiệc Mừng Hôn Lễ", "Lễ Đính Hôn"].map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Địa điểm *" placeholder="VD: Nhà hàng Hoa Sen, sảnh A" required {...f("venueName")} />
            <Field label="Địa chỉ *" required {...f("venueAddress")} />
          </div>
          <Field label="Link Google Maps" type="url" placeholder="https://maps.app.goo.gl/..." {...f("mapUrl")} />
          <TextArea
            label="Lời mời"
            placeholder="Sự hiện diện của quý khách là niềm vinh hạnh cho gia đình chúng tôi."
            {...f("message")}
          />
        </div>
      </Group>

      <Group title="5. Lịch trình & dress code">
        <div className="space-y-4">
          <TextArea
            label="Lịch trình ngày cưới"
            hint='Mỗi mốc một dòng, bắt đầu bằng giờ. VD: "18:00 Làm lễ"'
            rows={5}
            {...f("timeline")}
          />
          <Field label="Dress code" placeholder="VD: Tông màu pastel, trắng, kem" {...f("dressCode")} />
          <DressColors defaultValue={v.dressColors} />
        </div>
      </Group>

      <Group
        title="6. Hộp quà mừng"
        hint="Khách quét mã QR để chuyển khoản mừng cưới. Không bắt buộc."
        badge={limits.giftBox ? undefined : "Premium"}
      >
        {!limits.giftBox && (
          <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Bạn có thể điền trước. Hộp quà mừng sẽ hiện trên thiệp sau khi nâng cấp Premium.
          </p>
        )}
        <div className="grid gap-6 sm:grid-cols-2">
          {(["groom", "bride"] as const).map((side) => (
            <div key={side} className="space-y-3">
              <p className="text-sm font-semibold text-brand">{side === "groom" ? "Chú rể" : "Cô dâu"}</p>
              <label className="block">
                <span className="field-label">Ngân hàng</span>
                <select
                  name={`${side}BankBin`}
                  defaultValue={v[`${side}BankBin`]}
                  className="field-input"
                  aria-invalid={!!e[`${side}BankBin`]?.length}
                >
                  <option value="">-- Không dùng --</option>
                  {BANKS.map((b) => (
                    <option key={b.bin} value={b.bin}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <FieldErrors errors={e[`${side}BankBin`]} />
              </label>
              <Field label="Số tài khoản" inputMode="numeric" {...f(`${side}BankAccount`)} />
              <Field label="Tên chủ tài khoản" placeholder="NGUYEN VAN A" {...f(`${side}BankHolder`)} />
            </div>
          ))}
        </div>
      </Group>

      <div className="sticky bottom-0 -mx-6 flex items-center gap-3 border-t border-stone-200 bg-white/95 px-6 py-4 backdrop-blur">
        <SubmitButton>{submitLabel}</SubmitButton>
        <Link href="/quan-ly" className="text-sm font-semibold text-stone-600">
          Quay lại
        </Link>
        <div className="ml-auto">
          <FormMessage message={state.message} ok={state.ok} />
        </div>
      </div>
    </form>
  );
}

/** Chọn tối đa 6 màu trang phục; gửi lên dạng "#111111,#a8c2a5" */
function DressColors({ defaultValue }: { defaultValue: string }) {
  const [colors, setColors] = useState(() => defaultValue.split(",").filter(Boolean));
  return (
    <div>
      <span className="field-label">Bảng màu trang phục</span>
      <input type="hidden" name="dressColors" value={colors.join(",")} />
      <div className="flex flex-wrap items-center gap-2">
        {colors.map((c, i) => (
          <span key={i} className="relative">
            <input
              type="color"
              value={c}
              onChange={(e) => setColors(colors.map((x, j) => (j === i ? e.target.value : x)))}
              className="h-10 w-10 cursor-pointer rounded-full border border-stone-300 p-0.5"
              aria-label={`Màu ${i + 1}`}
            />
            <button
              type="button"
              onClick={() => setColors(colors.filter((_, j) => j !== i))}
              className="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-stone-700 text-[10px] leading-4 text-white"
              aria-label="Bỏ màu"
            >
              ×
            </button>
          </span>
        ))}
        {colors.length < 6 && (
          <button
            type="button"
            onClick={() => setColors([...colors, "#a8c2a5"])}
            className="h-10 rounded-full border border-dashed border-stone-400 px-3 text-sm text-stone-600 hover:border-brand hover:text-brand"
          >
            + Thêm màu
          </button>
        )}
      </div>
    </div>
  );
}

function Group({ title, hint, badge, children }: { title: string; hint?: string; badge?: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="flex items-center gap-2 text-lg font-semibold">
        {title}
        {badge && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{badge}</span>
        )}
      </legend>
      {hint && <p className="mb-4 mt-1 text-sm text-stone-500">{hint}</p>}
      {!hint && <div className="mb-4" />}
      {children}
    </fieldset>
  );
}
