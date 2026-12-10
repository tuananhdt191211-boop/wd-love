"use client";

import Link from "next/link";
import { useActionState, useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject, type SyntheticEvent } from "react";
import { flushSync } from "react-dom";
import type { Plan } from "@/generated/prisma/enums";
import { Field, FieldErrors, FormMessage, SubmitButton, TextArea } from "@/components/ui";
import { formatWeddingDate, formatWeddingTime, parseVietnamDateTime } from "@/lib/dates";
import { ALBUM_SECONDS, ALBUM_SECONDS_DEFAULT, ALBUM_STYLES, ALBUM_STYLE_LABEL } from "@/lib/album";
import { encodeDraft } from "@/lib/draft";
import { SIDES } from "@/lib/events";
import { formatLunarDate } from "@/lib/lunar";
import { PLANS, limitMessage, nextPlanFor } from "@/lib/plans";
import type { PickerTrack } from "@/lib/tracks";
import type { FormState } from "@/lib/validation";
import { BANKS } from "@/lib/vietqr";
import { WEDDING_FORM_FIELDS, type WeddingFormField, type WeddingFormValues } from "@/lib/wedding-form";
import { EventsEditor } from "./EventsEditor";
import { parseDraft, useFormDraft, type FormDraft } from "./form-draft";
import { LivePreview } from "./LivePreview";
import { MusicPicker } from "./MusicPicker";
import { TemplatePicker } from "./TemplatePicker";
import { Icon, type IconName } from "@/components/MenuIcon";
import { WEDDING_LANGS, isWeddingLang, type WeddingLang } from "@/templates/i18n";
import { useAiEnabled } from "@/components/Translatable";
import { WEDDING_EN_PAIRS, type WeddingEnSource } from "@/lib/translate";

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  plan: Plan;
  defaults: WeddingFormValues;
  submitLabel: string;
  /** Có khi sửa thiệp: xem trước dùng ảnh/nhạc thật của thiệp, cho tải nhạc riêng */
  weddingId?: string;
  library: PickerTrack[];
  ownTracks?: PickerTrack[];
};

type Step = {
  title: string;
  icon: IconName;
  hint: string;
  /** id mục trên thiệp để khung xem trước cuộn tới ("top" = đầu thiệp) */
  section: string;
  fields: WeddingFormField[];
  /** Bắt buộc điền mới coi là xong; bỏ trống = bước tùy chọn, xong khi có điền gì đó */
  required?: WeddingFormField[];
};

const BANK_FIELDS: WeddingFormField[] = [
  "groomBankBin",
  "groomBankAccount",
  "groomBankHolder",
  "brideBankBin",
  "brideBankAccount",
  "brideBankHolder",
];

const STEPS: Step[] = [
  { title: "Mẫu thiệp", icon: "palette", hint: "Đổi mẫu bất cứ lúc nào, thông tin đã nhập được giữ nguyên.", section: "top", fields: ["templateId", "lang"], required: ["templateId"] },
  {
    title: "Cặp đôi",
    icon: "users",
    hint: "Tên hai bạn và đôi lời giới thiệu. Thông tin gia đình không bắt buộc.",
    section: "inv-couple",
    fields: ["groomName", "brideName", "coupleStory", "coupleStoryEn", "groomFather", "groomMother", "groomFamilyAddress", "brideFather", "brideMother", "brideFamilyAddress"],
    required: ["groomName", "brideName"],
  },
  {
    title: "Lễ cưới",
    icon: "heart",
    hint: "Ngày giờ, địa điểm và lịch trình. Ngày âm lịch được tự tính. Hai họ tổ chức lễ khác ngày, khác nơi thì thêm lễ ở cuối bước.",
    section: "inv-ceremony",
    fields: ["eventTitle", "eventDate", "venueName", "venueAddress", "mapUrl", "eventSide", "message", "messageEn", "eventTitleEn", "timeline", "extraEvents"],
    required: ["eventDate", "venueName", "venueAddress"],
  },
  {
    title: "Album",
    icon: "image",
    hint: "Cách album ảnh hiện trên thiệp: theo mẫu, carousel 3D hay lật ảnh, và bao nhiêu giây thì tự chuyển ảnh.",
    section: "inv-album",
    fields: ["albumStyle", "albumSeconds"],
  },
  {
    title: "Nhạc",
    icon: "music",
    hint: "Trạm phát nhạc: chọn bài phát trên thiệp và cho khách gửi yêu cầu bài hát.",
    section: "inv-music",
    fields: ["tracks", "musicShuffle", "songRequests"],
  },
  {
    title: "Trang phục",
    icon: "dress",
    hint: "Gợi ý trang phục và khách sạn cho khách ở xa. Không bắt buộc.",
    section: "inv-dress",
    fields: ["dressCode", "dressColors", "hotelName", "hotelAddress", "hotelUrl"],
  },
  { title: "Quà mừng", icon: "gift", hint: "Khách quét mã QR để chuyển khoản mừng cưới. Không bắt buộc.", section: "inv-gift", fields: BANK_FIELDS },
];

/** Trường không tính khi xét "đã điền" (luôn có giá trị mặc định) */
const ALWAYS_SET = new Set<WeddingFormField>(["songRequests", "musicShuffle", "eventTitle", "albumStyle", "albumSeconds", "lang"]);

function stepDone(step: Step, values: Partial<Record<WeddingFormField, string>>) {
  if (step.required) return step.required.every((f) => values[f]?.trim());
  return step.fields.some((f) => !ALWAYS_SET.has(f) && values[f]?.trim());
}

const INVITE_SAMPLES = [
  "Sự hiện diện của quý khách là niềm vinh hạnh cho gia đình chúng tôi.",
  "Trân trọng kính mời quý khách đến dự bữa tiệc thân mật mừng lễ thành hôn của chúng tôi.",
  "Rất mong bạn dành chút thời gian đến chung vui cùng chúng mình trong ngày đặc biệt này!",
];
const STORY_SAMPLES = [
  "Đi qua bao ngày tháng cùng nhau, cuối cùng tụi mình cũng chọn dừng chân ở bến đỗ mang tên gia đình. Hẹn gặp bạn trong ngày vui nhất của chúng mình!",
  "Từ hai người xa lạ, chúng mình đã cùng nhau đi qua bao mùa mưa nắng. Và giờ đây, chúng mình chọn nắm tay nhau về chung một nhà.",
  "Cảm ơn bạn đã đồng hành cùng tụi mình suốt chặng đường qua. Ngày vui này sẽ trọn vẹn hơn khi có bạn!",
];
const TIMELINE_PRESETS: [string, string][] = [
  ["Tiệc tối", "17:30 Đón khách\n18:00 Làm lễ\n18:30 Khai tiệc\n20:30 Tiễn khách"],
  ["Tiệc trưa", "10:30 Đón khách\n11:00 Làm lễ\n11:30 Khai tiệc\n13:30 Tiễn khách"],
  ["Lễ tại nhà", "08:00 Lễ gia tiên nhà gái\n09:30 Rước dâu\n10:30 Lễ gia tiên nhà trai\n11:30 Tiệc mừng"],
];
const EVENT_TITLES = ["Lễ Thành Hôn", "Lễ Vu Quy", "Tiệc Cưới", "Lễ Báo Hỷ", "Tiệc Mừng Hôn Lễ", "Lễ Đính Hôn"];

/**
 * Form tạo/sửa thiệp theo từng bước, kèm khung xem trước thiệp thật cập nhật khi gõ.
 * Mọi bước nằm chung một <form> (bước khác chỉ bị ẩn) nên một lần bấm lưu gửi đủ dữ liệu.
 * Ô bắt buộc nằm ở bước đang ẩn mà còn trống: tự chuyển tới bước đó và báo lỗi.
 */
export function WeddingForm(props: Props & { draftKey: string; pickedTemplate?: boolean }) {
  const { draftKey, pickedTemplate, ...rest } = props;
  const { raw, save, clear } = useFormDraft(draftKey);
  const base = JSON.stringify(rest.defaults);

  // Quyết định khôi phục nháp đúng một lần, ngay khi đọc được localStorage (undefined = chưa quyết định).
  // Thiệp mới: luôn khôi phục; sửa thiệp: chỉ khi thiệp chưa được lưu khác đi kể từ lúc bắt đầu nháp.
  const [draft, setDraft] = useState<FormDraft | null | undefined>(undefined);
  if (draft === undefined && raw !== null) {
    const d = parseDraft(raw);
    setDraft(d && (!rest.weddingId || d.base === base) && JSON.stringify({ ...rest.defaults, ...d.v }) !== base ? d : null);
  }
  const [bannerHidden, setBannerHidden] = useState(false);
  const defaults = draft
    ? { ...rest.defaults, ...draft.v, ...(pickedTemplate ? { templateId: rest.defaults.templateId } : {}) }
    : rest.defaults;

  const onDraft = useCallback((v: WeddingFormValues) => save(v, base), [save, base]);
  const onSaved = useCallback(() => {
    clear();
    setBannerHidden(true);
  }, [clear]);

  return (
    <>
      {draft && !bannerHidden && (
        <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span className="flex-1">
            <Icon name="edit" /> Đã khôi phục thông tin bạn điền dở lúc <b>{draftTime(draft.at)}</b>
            {rest.weddingId ? " (chưa lưu vào thiệp)." : "."}
            {pickedTemplate && " Mẫu thiệp dùng mẫu bạn vừa chọn."}
          </span>
          <button
            type="button"
            onClick={() => {
              if (!confirm("Bỏ bản nháp và quay về thông tin ban đầu?")) return;
              clear();
              setDraft(null);
            }}
            className="font-semibold underline underline-offset-2"
          >
            Bỏ bản nháp
          </button>
        </div>
      )}
      <WeddingFormInner
        key={draft ? `draft-${draft.at}` : "saved"}
        {...rest}
        defaults={defaults}
        isNew={!rest.weddingId}
        onDraft={onDraft}
        onSaved={onSaved}
      />
    </>
  );
}

function draftTime(at: number) {
  const d = new Date(at);
  const time = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === new Date().toDateString() ? time : `${time} ${d.toLocaleDateString("vi-VN")}`;
}

function WeddingFormInner({
  action,
  plan,
  defaults: initial,
  submitLabel,
  weddingId,
  library,
  ownTracks = [],
  isNew,
  onDraft,
  onSaved,
}: Props & { isNew: boolean; onDraft: (v: WeddingFormValues) => void; onSaved: () => void }) {
  const [state, formAction] = useActionState(action, {});
  const v: WeddingFormValues = { ...initial, ...state.values };
  const e = state.errors ?? {};
  const limits = PLANS[plan];
  const form = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  // Thiệp tiếng Anh / song ngữ: hiện thêm ô bản tiếng Anh cạnh lời mời, câu chuyện, tên lễ, trang phục
  const [lang, setLang] = useState<WeddingLang>(isWeddingLang(v.lang) ? v.lang : "vi");
  const en = lang !== "vi";
  const [done, setDone] = useState<boolean[]>(() => STEPS.map((s) => stepDone(s, v)));
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [date, setDate] = useState(v.eventDate);
  const [songRequests, setSongRequests] = useState(v.songRequests !== "0");
  const [musicShuffle, setMusicShuffle] = useState(v.musicShuffle === "1");
  const last = STEPS.length - 1;

  // Server báo lỗi: chuyển tới bước đầu tiên có lỗi (điều chỉnh state theo kết quả mới, không cần effect)
  const [seenState, setSeenState] = useState(state);
  if (seenState !== state) {
    setSeenState(state);
    const bad = STEPS.findIndex((s) => s.fields.some((f) => state.errors?.[f]?.length));
    if (bad >= 0) setStep(bad);
  }

  /* ---------- Xem trước trực tiếp: đọc form, nén, đổi src iframe (debounce) ---------- */
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Khách đã sửa gì đó trong form: từ đó mới lưu nháp (mở form không thôi thì không) */
  const dirty = useRef(false);
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);
  const update = useCallback(
    (edited: boolean) => {
      if (edited) dirty.current = true;
      clearTimeout(timer.current);
      timer.current = setTimeout(async () => {
        if (!form.current) return;
        const fd = new FormData(form.current);
        const values: Partial<Record<WeddingFormField, string>> = {};
        const all = {} as WeddingFormValues;
        for (const k of WEDDING_FORM_FIELDS) {
          const val = fd.get(k);
          all[k] = typeof val === "string" ? val : "";
          if (all[k] !== "") values[k] = all[k];
        }
        setDone(STEPS.map((s) => stepDone(s, values)));
        if (dirty.current) {
          onDraft(all);
          setDraftSavedAt(Date.now());
        }
        const d = await encodeDraft(values);
        setPreviewSrc(`/xem-truoc?${weddingId ? `w=${weddingId}&` : ""}d=${d}`);
      }, 450);
    },
    [weddingId, onDraft],
  );
  const refresh = useCallback(() => update(true), [update]);
  useEffect(() => {
    update(false);
    return () => clearTimeout(timer.current);
  }, [update]);

  // Lưu xong thì bỏ nháp; server báo lỗi thì giữ lại đúng những gì vừa gửi
  useEffect(() => {
    if (state.ok) onSaved();
    else if (state.values) onDraft({ ...initial, ...state.values });
  }, [state, onSaved, onDraft, initial]);

  /* ---------- Điều hướng giữa các bước ---------- */
  const stepEl = (i: number) => form.current?.querySelector<HTMLElement>(`[data-step="${i}"]`);
  /** Kiểm tra ô bắt buộc của bước đang mở trước khi sang bước sau */
  const validStep = (i: number) => {
    for (const el of stepEl(i)?.querySelectorAll<HTMLInputElement>("input, textarea, select") ?? []) {
      if (!el.checkValidity()) {
        el.reportValidity();
        return false;
      }
    }
    return true;
  };
  const go = (i: number) => {
    setStep(Math.max(0, Math.min(last, i)));
    form.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const next = () => validStep(step) && go(step + 1);

  // Trình duyệt chặn gửi vì ô bắt buộc ở bước đang ẩn: mở bước đó rồi hiện thông báo của trình duyệt
  const handledInvalid = useRef(0);
  const onInvalid = (ev: SyntheticEvent<HTMLFormElement>) => {
    const el = ev.target as HTMLInputElement;
    ev.preventDefault();
    if (Date.now() - handledInvalid.current < 500) return;
    handledInvalid.current = Date.now();
    const i = Number(el.closest<HTMLElement>("[data-step]")?.dataset.step);
    if (!Number.isNaN(i) && i !== step) flushSync(() => setStep(i));
    el.reportValidity();
  };

  // Enter trong ô nhập: sang bước sau thay vì gửi form
  const onKeyDown = (ev: KeyboardEvent<HTMLFormElement>) => {
    const t = ev.target as HTMLElement;
    if (ev.key !== "Enter" || t.tagName !== "INPUT" || (t as HTMLInputElement).type === "submit") return;
    ev.preventDefault();
    if (step < last) next();
  };

  /** Điền nhanh câu mẫu vào một ô */
  const fill = (name: WeddingFormField, text: string) => {
    const el = form.current?.elements.namedItem(name);
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      el.value = text;
      el.focus();
      refresh();
    }
  };

  const f = (name: WeddingFormField) => ({ name, defaultValue: v[name], errors: e[name] });
  const parsedDate = parseVietnamDateTime(date);
  const doneCount = done.filter(Boolean).length;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
      <form
        ref={form}
        action={formAction}
        onInput={refresh}
        onChange={refresh}
        onInvalidCapture={onInvalid}
        onKeyDown={onKeyDown}
        // Thiệp mới tạo xong thì chuyển trang ngay: bỏ nháp từ lúc gửi (lỗi thì effect ở trên lưu lại)
        onSubmit={() => isNew && onSaved()}
        className="min-w-0 scroll-mt-4"
      >
        {/* Thanh các bước */}
        <div className="mb-2 flex items-center justify-between text-xs text-stone-500">
          <span>
            Bước {step + 1}/{STEPS.length}
          </span>
          <span>
            Đã điền {doneCount}/{STEPS.length} mục
          </span>
        </div>
        <div className="mb-1 h-1.5 overflow-hidden rounded-full bg-stone-100">
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(doneCount / STEPS.length) * 100}%` }} />
        </div>
        <ol className="-mx-1 mb-8 flex gap-1 overflow-x-auto px-1 py-2">
          {STEPS.map((s, i) => {
            const hasError = s.fields.some((fl) => e[fl]?.length);
            return (
              <li key={s.title} className="shrink-0">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === step ? "step" : undefined}
                  className={`relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition ${
                    i === step ? "bg-stone-900 text-white" : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                  }`}
                >
                  <span aria-hidden>{done[i] && i !== step ? "✓" : <Icon name={s.icon} />}</span>
                  {s.title}
                  {!s.required && i !== 0 && i !== step && !done[i] && <span className="text-[10px] opacity-60">(tùy chọn)</span>}
                  {hasError && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-red-500" aria-label="Có lỗi" />}
                </button>
              </li>
            );
          })}
        </ol>

        {STEPS.map((s, i) => (
          <section key={s.title} data-step={i} hidden={i !== step}>
            <h2 className="text-xl font-semibold">
              <Icon name={s.icon} /> {s.title}
            </h2>
            <p className="mb-6 mt-1 text-sm text-stone-500">{s.hint}</p>

            {i === 0 && (
              <div className="space-y-8">
                <fieldset>
                  <legend className="mb-1 text-sm font-semibold">Ngôn ngữ thiệp</legend>
                  <p className="mb-3 text-sm text-stone-500">
                    Chữ cố định trên thiệp (nút, tiêu đề, ngày giờ) tự đổi theo ngôn ngữ. Lời mời, câu chuyện, trang phục có ô tiếng Anh riêng ở các bước sau.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {WEDDING_LANGS.map((l) => (
                      <label
                        key={l.value}
                        className="flex cursor-pointer flex-col gap-1 rounded-xl border border-stone-200 p-4 transition has-[:checked]:border-brand has-[:checked]:bg-brand/5 has-[:checked]:ring-1 has-[:checked]:ring-brand"
                      >
                        <span className="flex items-center gap-2 font-semibold">
                          <input
                            type="radio"
                            name="lang"
                            value={l.value}
                            checked={lang === l.value}
                            onChange={() => setLang(l.value)}
                            className="accent-brand"
                          />
                          {l.label}
                        </span>
                        <span className="text-sm text-stone-500">{l.hint}</span>
                      </label>
                    ))}
                  </div>
                  <FieldErrors errors={e.lang} />
                </fieldset>
                <TemplatePicker value={v.templateId} plan={plan} errors={e.templateId} />
              </div>
            )}

            {i === 1 && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Tên chú rể *" required autoComplete="off" placeholder="VD: Minh Khang" {...f("groomName")} />
                  <Field label="Tên cô dâu *" required autoComplete="off" placeholder="VD: Thu Hà" {...f("brideName")} />
                </div>
                <div>
                  <TextArea
                    label="Đôi lời về hai bạn"
                    placeholder="Kể ngắn về chuyện tình của hai bạn…"
                    hint="Ảnh chân dung cô dâu, chú rể chọn ở phần Ảnh cưới."
                    rows={4}
                    maxLength={800}
                    {...f("coupleStory")}
                  />
                  <Suggestions label="Gợi ý" items={STORY_SAMPLES} onPick={(t) => fill("coupleStory", t)} />
                </div>
                <div hidden={!en}>
                  <AiTranslate from={["coupleStory"]} form={form} onDone={refresh} />
                  <TextArea
                    label="Đôi lời về hai bạn (tiếng Anh)"
                    placeholder="Our story in a few words…"
                    hint="Bỏ trống thì thiệp tiếng Anh dùng bản tiếng Việt."
                    rows={4}
                    maxLength={800}
                    {...f("coupleStoryEn")}
                  />
                </div>
                <SubGroup title="Gia đình hai bên" hint="Bỏ trống thì thiệp không hiện phần này.">
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div className="space-y-3">
                      <p className="text-sm font-semibold text-brand">Nhà trai</p>
                      <Field label="Bố (Ông)" placeholder="Nguyễn Văn A" {...f("groomFather")} />
                      <Field label="Mẹ (Bà)" placeholder="Trần Thị B" {...f("groomMother")} />
                      <Field label="Địa chỉ" placeholder="Quận 3, TP. Hồ Chí Minh" {...f("groomFamilyAddress")} />
                    </div>
                    <div className="space-y-3">
                      <p className="text-sm font-semibold text-brand">Nhà gái</p>
                      <Field label="Bố (Ông)" {...f("brideFather")} />
                      <Field label="Mẹ (Bà)" {...f("brideMother")} />
                      <Field label="Địa chỉ" {...f("brideFamilyAddress")} />
                    </div>
                  </div>
                </SubGroup>
              </div>
            )}

            {i === 2 && (
              <div className="space-y-6">
                <p className="-mt-2 text-sm font-semibold text-brand">Lễ chính</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Field label="Tên lễ" list="event-titles" placeholder="Lễ Thành Hôn" {...f("eventTitle")} />
                    <datalist id="event-titles">
                      {EVENT_TITLES.map((t) => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <Field
                      label="Ngày giờ tổ chức *"
                      type="datetime-local"
                      required
                      onChange={(ev) => setDate(ev.target.value)}
                      {...f("eventDate")}
                    />
                    {parsedDate && !e.eventDate && (
                      <p className="mt-1 text-xs text-stone-600">
                        <span className="capitalize">{formatWeddingDate(parsedDate)}</span> lúc {formatWeddingTime(parsedDate)}
                        <br />
                        Âm lịch: {formatLunarDate(parsedDate)}
                      </p>
                    )}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Địa điểm *" placeholder="VD: Nhà hàng Hoa Sen, sảnh A" required {...f("venueName")} />
                  <Field label="Địa chỉ *" placeholder="Số nhà, đường, quận/huyện, tỉnh" required {...f("venueAddress")} />
                </div>
                <div>
                  <Field
                    label="Link Google Maps"
                    type="url"
                    placeholder="https://maps.app.goo.gl/..."
                    hint="Không bắt buộc: bỏ trống thì nút Chỉ đường tự tìm theo địa chỉ."
                    {...f("mapUrl")}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const fd = new FormData(form.current!);
                      const q = `${fd.get("venueName") ?? ""} ${fd.get("venueAddress") ?? ""}`.trim();
                      window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`, "_blank", "noopener");
                    }}
                    className="mt-1 text-xs font-semibold text-brand hover:underline"
                  >
                    <Icon name="search" /> Tìm địa điểm trên Google Maps (rồi bấm Chia sẻ → Sao chép đường liên kết, dán vào ô trên)
                  </button>
                </div>
                <label className="block sm:max-w-xs">
                  <span className="field-label">Lễ này dành cho</span>
                  <select name="eventSide" defaultValue={v.eventSide} className="field-input">
                    {SIDES.map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <span className="mt-1 block text-xs text-stone-500">
                    Chọn một bên khi lễ chỉ mời khách nhà trai hoặc nhà gái (gửi link riêng cho từng bên ở trang quản lý thiệp).
                  </span>
                  <FieldErrors errors={e.eventSide} />
                </label>
                <div>
                  <TextArea label="Lời mời" placeholder={INVITE_SAMPLES[0]} rows={3} maxLength={1000} {...f("message")} />
                  <Suggestions label="Gợi ý" items={INVITE_SAMPLES} onPick={(t) => fill("message", t)} />
                </div>
                <div hidden={!en} className="space-y-4">
                  <AiTranslate from={["message", "eventTitle"]} form={form} onDone={refresh} />
                  <TextArea
                    label="Lời mời (tiếng Anh)"
                    placeholder="We would be honoured by your presence as we celebrate our wedding."
                    hint="Bỏ trống thì thiệp tiếng Anh dùng bản tiếng Việt."
                    rows={3}
                    maxLength={1000}
                    {...f("messageEn")}
                  />
                  <Field
                    label="Tên lễ chính (tiếng Anh)"
                    placeholder="Wedding Ceremony"
                    hint="Bỏ trống thì tự dịch các tên lễ quen thuộc (Lễ Thành Hôn → Wedding ceremony, Lễ Vu Quy → Bride's family ceremony…)."
                    maxLength={40}
                    {...f("eventTitleEn")}
                  />
                </div>
                <div>
                  <TextArea
                    label="Lịch trình ngày cưới"
                    hint='Mỗi mốc một dòng, bắt đầu bằng giờ. VD: "18:00 Làm lễ"'
                    rows={5}
                    {...f("timeline")}
                  />
                  <Suggestions
                    label="Mẫu lịch trình"
                    items={TIMELINE_PRESETS.map(([name]) => name)}
                    onPick={(name) => fill("timeline", TIMELINE_PRESETS.find(([n]) => n === name)![1])}
                    short
                  />
                </div>
                <SubGroup
                  title="Có thêm lễ ở nơi khác, ngày khác?"
                  hint="VD: Lễ Vu Quy tại nhà gái ngày 14, Lễ Thành Hôn tại nhà trai ngày 15. Mỗi lễ có ngày giờ, địa điểm, bản đồ riêng và hiện trong mục Các lễ cưới trên thiệp."
                >
                  <EventsEditor
                    defaultValue={v.extraEvents}
                    errors={e.extraEvents}
                    onChange={refresh}
                    familyAddress={(side) => {
                      const val = form.current ? new FormData(form.current).get(`${side}FamilyAddress`) : null;
                      return typeof val === "string" ? val : "";
                    }}
                  />
                </SubGroup>
              </div>
            )}

            {i === 3 && (
              <div className="space-y-6">
                <fieldset>
                  <legend className="mb-3 text-sm font-semibold">Kiểu album ảnh</legend>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {ALBUM_STYLES.map((s) => (
                      <label
                        key={s}
                        className="flex cursor-pointer flex-col gap-1 rounded-xl border border-stone-200 p-4 transition has-[:checked]:border-brand has-[:checked]:bg-brand/5 has-[:checked]:ring-1 has-[:checked]:ring-brand"
                      >
                        <span className="flex items-center gap-2 font-semibold">
                          <input type="radio" name="albumStyle" value={s} defaultChecked={(v.albumStyle || "auto") === s} className="accent-brand" />
                          {ALBUM_STYLE_LABEL[s].title}
                        </span>
                        <span className="text-sm text-stone-500">{ALBUM_STYLE_LABEL[s].hint}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <div>
                  <label htmlFor="albumSeconds" className="mb-1 block text-sm font-semibold">
                    Tự chuyển ảnh sau
                  </label>
                  <select
                    id="albumSeconds"
                    name="albumSeconds"
                    defaultValue={v.albumSeconds || String(ALBUM_SECONDS_DEFAULT)}
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 sm:w-60"
                  >
                    {ALBUM_SECONDS.map((sec) => (
                      <option key={sec} value={sec}>
                        {sec === 0 ? "Không tự chuyển" : `${sec} giây`}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-sm text-stone-500">
                    Áp dụng cho Carousel 3D và Lật ảnh (và các mẫu có sẵn carousel). Khách vuốt ngang để xem ảnh khác, chạm vào ảnh
                    để phóng to; tự chuyển tạm dừng khi khách đang xem.
                  </p>
                  <FieldErrors errors={e.albumSeconds} />
                </div>
                <p className="rounded-xl bg-stone-50 p-4 text-sm text-stone-600">
                  Ảnh trong album lấy từ phần <b>Ảnh cưới</b> ở trang quản lý thiệp (cần ít nhất 2 ảnh).
                </p>
              </div>
            )}

            {i === 4 && (
              <div className="space-y-6">
                <MusicPicker
                  weddingId={weddingId}
                  library={library}
                  ownTracks={ownTracks}
                  defaultValue={v.tracks}
                  maxTracks={limits.maxTracks}
                  upgradeHint={nextPlanFor(plan, "maxTracks") ? limitMessage(plan, "maxTracks", "trong danh sách phát") : undefined}
                  errors={e.tracks}
                  onChange={refresh}
                />
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-200 p-4">
                  <input type="hidden" name="musicShuffle" value={musicShuffle ? "1" : "0"} />
                  <input
                    type="checkbox"
                    checked={musicShuffle}
                    onChange={(ev) => setMusicShuffle(ev.target.checked)}
                    className="mt-1 h-4 w-4 accent-brand"
                  />
                  <span>
                    <span className="block font-semibold"><Icon name="shuffle" /> Phát ngẫu nhiên mỗi lần mở thiệp</span>
                    <span className="block text-sm text-stone-500">
                      Mỗi lần khách mở thiệp, thứ tự bài được xáo lại nên bài phát đầu tiên sẽ khác nhau. Tắt nếu bạn muốn
                      luôn phát bài đầu danh sách trước.
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-200 p-4">
                  <input type="hidden" name="songRequests" value={songRequests ? "1" : "0"} />
                  <input
                    type="checkbox"
                    checked={songRequests}
                    onChange={(ev) => {
                      setSongRequests(ev.target.checked);
                      refresh();
                    }}
                    className="mt-1 h-4 w-4 accent-brand"
                  />
                  <span>
                    <span className="block font-semibold">Cho khách gửi yêu cầu bài hát</span>
                    <span className="block text-sm text-stone-500">
                      Khách gửi tên bài muốn nghe kèm lời nhắn. Bạn xem danh sách ở trang quản lý thiệp để gửi ban nhạc/DJ.
                    </span>
                  </span>
                </label>
              </div>
            )}

            {i === 5 && (
              <div className="space-y-5">
                <Field label="Dress code" placeholder="VD: Tông màu pastel, trắng, kem" {...f("dressCode")} />
                <div hidden={!en}>
                  <AiTranslate from={["dressCode"]} form={form} onDone={refresh} />
                  <Field label="Dress code (tiếng Anh)" placeholder="E.g. Pastel tones, white, cream" maxLength={200} {...f("dressCodeEn")} />
                </div>
                <DressColors defaultValue={v.dressColors} onChange={refresh} />
                <div className="space-y-3 border-t border-stone-200 pt-5">
                  <p className="text-sm font-semibold text-brand">Khách sạn gợi ý (cho khách ở xa)</p>
                  <Field label="Tên khách sạn" placeholder="VD: Khách sạn Hoa Sen" {...f("hotelName")} />
                  <Field label="Địa chỉ / ghi chú" placeholder="VD: Cách nhà hàng 5 phút, báo tên cô dâu để được giá ưu đãi" {...f("hotelAddress")} />
                  <Field label="Link đặt phòng hoặc bản đồ" placeholder="https://..." {...f("hotelUrl")} />
                </div>
              </div>
            )}

            {i === 6 && (
              <div>
                {!limits.giftBox && (
                  <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    Hộp quà mừng là tính năng Premium. Bạn có thể điền trước, hộp quà sẽ hiện trên thiệp sau khi nâng cấp.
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
                      <Field label="Tên chủ tài khoản" placeholder="NGUYEN VAN A" style={{ textTransform: "uppercase" }} {...f(`${side}BankHolder`)} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        ))}

        {/* Thanh bước dưới đáy: một hàng gọn trên điện thoại (không che nội dung), chừa vùng an toàn của iPhone */}
        <div
          className="sticky bottom-0 z-10 -mx-6 mt-10 border-t border-stone-200 bg-white/95 px-4 pt-3 backdrop-blur sm:px-6 sm:pt-4"
          style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center gap-2 sm:gap-3">
            {step > 0 ? (
              <button type="button" onClick={() => go(step - 1)} className="btn-secondary shrink-0 px-3.5 sm:px-5" aria-label="Quay lại bước trước">
                ←<span className="hidden sm:inline"> Quay lại</span>
              </button>
            ) : (
              <Link href="/quan-ly" className="shrink-0 px-1 text-sm font-semibold text-stone-600">
                Hủy
              </Link>
            )}
            {step < last && (
              <button type="button" onClick={next} className="btn-secondary min-w-0 flex-1 truncate px-3 sm:flex-none sm:px-5">
                <span className="truncate">Tiếp: {STEPS[step + 1].title} →</span>
              </button>
            )}
            {draftSavedAt && !state.ok && (
              <span className="ml-auto hidden text-xs text-stone-500 sm:inline" title="Lưu trên trình duyệt này; bấm nút bên cạnh để lưu vào thiệp">
                ✓ Đã lưu nháp {draftTime(draftSavedAt)}
              </span>
            )}
            <SubmitButton className={`shrink-0 px-4 sm:px-6 ${step < last ? "" : "ml-auto"} ${draftSavedAt && !state.ok ? "" : "sm:ml-auto"}`}>{submitLabel}</SubmitButton>
          </div>
          {draftSavedAt && !state.ok && <p className="mt-1.5 text-center text-[11px] text-stone-500 sm:hidden">✓ Đã lưu nháp {draftTime(draftSavedAt)}</p>}
          {state.message && (
            <div className="mt-2 w-full">
              <FormMessage message={state.message} ok={state.ok} />
            </div>
          )}
        </div>
      </form>

      <LivePreview src={previewSrc} section={STEPS[step].section} />
    </div>
  );
}

/** Nút điền nhanh câu mẫu */
function Suggestions({ label, items, onPick, short }: { label: string; items: string[]; onPick: (t: string) => void; short?: boolean }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-stone-500">{label}:</span>
      {items.map((t, i) => (
        <button
          key={t}
          type="button"
          onClick={() => onPick(t)}
          title={t}
          className="max-w-[16rem] truncate rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-700 hover:bg-brand/10 hover:text-brand"
        >
          {short ? t : `Mẫu ${i + 1}: ${t}`}
        </button>
      ))}
    </div>
  );
}

function SubGroup({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-xl border border-stone-200 p-4">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      {hint && <p className="mb-3 text-xs text-stone-500">{hint}</p>}
      {children}
    </fieldset>
  );
}

const PALETTES: [string, string[]][] = [
  ["Pastel", ["#f8d7da", "#fde2c8", "#d8e8d0", "#d6e4f0"]],
  ["Trắng – be", ["#ffffff", "#f5efe2", "#e6d5b8", "#c8b08a"]],
  ["Xanh rêu", ["#f5efe2", "#a8c2a5", "#6d7650", "#3f4a2f"]],
  ["Đỏ – vàng", ["#b3122e", "#e8b04a", "#f6e7c1", "#7a0f1f"]],
  ["Đen – trắng", ["#111111", "#ffffff", "#9ca3af"]],
];

/** Chọn tối đa 6 màu trang phục; gửi lên dạng "#111111,#a8c2a5" */
function DressColors({ defaultValue, onChange }: { defaultValue: string; onChange: () => void }) {
  const [colors, setColors] = useState(() => defaultValue.split(",").filter(Boolean));
  const set = (next: string[]) => {
    setColors(next);
    onChange(); // debounce trong form cha: đọc input ẩn sau khi đã render giá trị mới
  };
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
              onChange={(e) => set(colors.map((x, j) => (j === i ? e.target.value : x)))}
              className="h-10 w-10 cursor-pointer rounded-full border border-stone-300 p-0.5"
              aria-label={`Màu ${i + 1}`}
            />
            <button
              type="button"
              onClick={() => set(colors.filter((_, j) => j !== i))}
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
            onClick={() => set([...colors, "#a8c2a5"])}
            className="h-10 rounded-full border border-dashed border-stone-400 px-3 text-sm text-stone-600 hover:border-brand hover:text-brand"
          >
            + Thêm màu
          </button>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-stone-500">Bảng màu gợi ý:</span>
        {PALETTES.map(([name, list]) => (
          <button
            key={name}
            type="button"
            onClick={() => set(list)}
            className="flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-700 hover:bg-stone-200"
          >
            <span className="flex -space-x-1">
              {list.map((c) => (
                <span key={c} className="h-3 w-3 rounded-full ring-1 ring-white" style={{ background: c }} />
              ))}
            </span>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * "Dịch bằng AI": đọc các ô tiếng Việt của bước này, điền bản dịch vào ô tiếng Anh tương ứng (/api/ai/dich, kind "wedding").
 * Chỉ điền ô tiếng Anh còn trống; ô nào cũng đã có chữ thì hỏi trước khi ghi đè. Ẩn khi admin chưa bật Trợ lý AI.
 */
function AiTranslate({ from, form, onDone }: { from: WeddingEnSource[]; form: RefObject<HTMLFormElement | null>; onDone: () => void }) {
  const on = useAiEnabled();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!on) return null;

  const input = (name: string) => {
    const el = form.current?.elements.namedItem(name);
    return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el : null;
  };
  const pairs = WEDDING_EN_PAIRS.filter(([vi]) => from.includes(vi));

  const run = async () => {
    const fields = Object.fromEntries(pairs.map(([vi]) => [vi, input(vi)?.value.trim() ?? ""]).filter(([, v]) => v));
    if (!Object.keys(fields).length) return setMsg({ ok: false, text: "Điền chữ tiếng Việt trước đã" });
    const targets = pairs.filter(([vi]) => fields[vi]).map(([, en]) => en);
    const empty = targets.filter((en) => !input(en)?.value.trim());
    const overwrite = !empty.length;
    if (overwrite && !window.confirm("Các ô tiếng Anh đã có chữ. Dịch lại và ghi đè?")) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/ai/dich", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "wedding", fields }) });
      const j = (await r.json().catch(() => ({}))) as { fields?: Record<string, string>; error?: string };
      if (!r.ok || !j.fields) throw new Error(j.error || "Không dịch được, thử lại sau");
      let n = 0;
      for (const en of overwrite ? targets : empty) {
        const el = input(en);
        const v = j.fields[en];
        if (el && v) {
          el.value = v.slice(0, el.maxLength > 0 ? el.maxLength : 1000);
          n++;
        }
      }
      onDone();
      setMsg({ ok: true, text: n ? `Đã điền ${n} ô tiếng Anh, bạn đọc lại và sửa nếu cần` : "Không có ô nào cần điền" });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Không dịch được, thử lại sau" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-600 transition hover:bg-rose-100 disabled:opacity-60"
      >
        <Icon name="translate" /> {busy ? "Đang dịch…" : "Dịch sang tiếng Anh bằng AI"}
      </button>
      {msg && <span className={msg.ok ? "text-emerald-700" : "text-red-600"}>{msg.text}</span>}
    </p>
  );
}
