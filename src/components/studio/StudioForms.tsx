"use client";

import { useActionState, useState } from "react";
import {
  createStudioAlbum,
  saveCreatorProfile,
  updateAlbumVisibility,
  type StudioActionState,
} from "@/app/actions/studio";
import { Field, FieldErrors, FormMessage, SubmitButton, TextArea } from "@/components/ui";
import { SPECIALTIES_BY_ROLE, type StudioRole } from "@/lib/studio-tags";
import { LINK_KINDS, LINK_META } from "@/lib/studio-links";
import { SocialIcon } from "./SocialLinks";
import { Icon, type IconName } from "@/components/MenuIcon";

type Visibility = "PUBLIC" | "PASSCODE" | "PRIVATE";

/** "Ảnh cưới Đà Lạt" -> "anh-cuoi-da-lat" (bản cho trình duyệt; src/lib/slug.ts dùng node:crypto nên không import được) */
export function toSlug(text: string, max = 60) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/, "");
}

/** Như toSlug nhưng giữ dấu gạch cuối để người dùng gõ tiếp được "anh-cuoi-…" */
function slugInput(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-/, "")
    .slice(0, 60);
}

const VISIBILITY_OPTIONS: { value: Visibility; icon: IconName; label: string; hint: string }[] = [
  { value: "PUBLIC", icon: "domain", label: "Công khai", hint: "Ai cũng xem được, hiện trên trang cá nhân và Khám phá" },
  { value: "PASSCODE", icon: "key", label: "Khóa PIN", hint: "Gửi link + mã PIN cho khách để trả ảnh" },
  { value: "PRIVATE", icon: "lock", label: "Riêng tư", hint: "Chỉ bạn xem được" },
];

function VisibilityPicker({ value, onChange }: { value: Visibility; onChange: (v: Visibility) => void }) {
  return (
    <fieldset>
      <legend className="field-label">Ai được xem album?</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {VISIBILITY_OPTIONS.map((o) => (
          <label
            key={o.value}
            className={`cursor-pointer rounded-2xl border p-3 text-sm transition ${
              value === o.value ? "border-rose-400 bg-rose-50 ring-1 ring-rose-400" : "border-stone-200 bg-white hover:border-stone-300"
            }`}
          >
            <input type="radio" name="visibility" value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            <span className="font-semibold">
              <Icon name={o.icon} /> {o.label}
            </span>
            <span className="mt-1 block text-xs text-stone-500">{o.hint}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Toggle({ name, label, hint, defaultChecked }: { name: string; label: string; hint?: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 accent-rose-500" />
      <span>
        <b>{label}</b>
        {hint && <span className="block text-xs text-stone-500">{hint}</span>}
      </span>
    </label>
  );
}

type ProfileInput = {
  username: string;
  displayName: string;
  role: StudioRole;
  bio: string | null;
  contactZalo: string | null;
  location: string | null;
  websiteUrl: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  tiktokUrl: string | null;
  specialties: string[];
  isPublic: boolean;
} | null;

const ROLE_CARDS: { role: StudioRole; icon: IconName; title: string; desc: string }[] = [
  { role: "PHOTOGRAPHER", icon: "camera", title: "Nhiếp ảnh gia", desc: "Khoe ảnh, mở album trả ảnh cho khách, bán bản gốc" },
  { role: "ARTIST", icon: "palette", title: "Họa sĩ", desc: "Khoe tranh, nhận đặt vẽ, ký họa tiệc cưới, thiết kế thiệp" },
  { role: "CLIENT", icon: "handshake", title: "Khách hàng", desc: "Đăng nhu cầu để thợ chụp, họa sĩ tìm đến bạn" },
];

/** Gợi ý theo vai trò cho ô giới thiệu và tiêu đề nhóm thẻ */
const ROLE_COPY: Record<StudioRole, { tags: string; tagsHint: string; bio: string; bioPlaceholder: string }> = {
  PHOTOGRAPHER: {
    tags: "Chuyên môn",
    tagsHint: "Khách lọc theo các thẻ này ở trang Khám phá.",
    bio: "Giới thiệu (phong cách, kinh nghiệm, gói chụp, bảng giá…)",
    bioPlaceholder: "Mình là nhiếp ảnh gia cưới 6 năm kinh nghiệm, phong cách tự nhiên, ánh sáng mềm. Gói phóng sự cưới từ…",
  },
  ARTIST: {
    tags: "Chuyên môn",
    tagsHint: "Khách lọc theo các thẻ này ở trang Khám phá.",
    bio: "Giới thiệu (chất liệu, phong cách, thời gian hoàn thành, giá…)",
    bioPlaceholder: "Mình vẽ chân dung màu nước và ký họa trực tiếp tại tiệc cưới, hoàn thành tranh trong 7 ngày…",
  },
  CLIENT: {
    tags: "Bạn đang cần",
    tagsHint: "Thợ chụp và họa sĩ xem nhu cầu này ở mục “Khách tìm thợ”.",
    bio: "Mô tả nhu cầu (ngày cưới, địa điểm, phong cách thích, ngân sách…)",
    bioPlaceholder: "Bọn mình cưới tháng 12/2027 ở Đà Nẵng, cần thợ chụp phóng sự cả ngày, thích màu phim, ngân sách khoảng…",
  },
};

function FormSection({ step, title, hint, children }: { step: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5">
      <h3 className="flex items-center gap-2.5 font-bold text-stone-900">
        <span className="grid h-7 w-7 shrink-0 place-content-center rounded-full bg-gradient-to-br from-rose-500 to-orange-400 text-xs text-white">{step}</span>
        {title}
      </h3>
      {hint && <p className="ml-[2.375rem] mt-0.5 text-xs text-stone-500">{hint}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

/**
 * Tạo / sửa hồ sơ (username là đường dẫn /studio/{username}), chia 5 phần đánh số.
 * Thẻ chuyên môn đổi ngay theo vai trò đang chọn; thẻ đã tick của từng vai trò được giữ lại nếu đổi qua đổi lại.
 */
export function StudioProfileForm({ profile, suggestedName }: { profile: ProfileInput; suggestedName?: string }) {
  const [state, action] = useActionState<StudioActionState, FormData>(saveCreatorProfile, {});
  const v = state.values;
  const errors = state.fieldErrors ?? {};
  const savedRole = (v?.role ?? profile?.role ?? "PHOTOGRAPHER") as StudioRole;
  const [role, setRole] = useState<StudioRole>(savedRole);
  const [tags, setTags] = useState<Set<string>>(() => new Set(v ? v.specialties.split(",").filter(Boolean) : (profile?.specialties ?? [])));
  const isPublic = v ? v.isPublic === "on" : (profile?.isPublic ?? true);
  const copy = ROLE_COPY[role];
  const roleTags = SPECIALTIES_BY_ROLE[role];
  const picked = roleTags.filter((t) => tags.has(t.value)).length;

  const toggleTag = (value: string) =>
    setTags((cur) => {
      const next = new Set(cur);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return next;
    });

  return (
    <form action={action} className="space-y-4">
      <FormSection step={1} title="Bạn là ai?">
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Vai trò">
          {ROLE_CARDS.map((c) => (
            <label key={c.role} className="cursor-pointer">
              <input type="radio" name="role" value={c.role} checked={role === c.role} onChange={() => setRole(c.role)} className="peer sr-only" />
              <span className="flex h-full gap-3 rounded-2xl border-2 border-stone-200 bg-white p-3 transition hover:border-rose-200 peer-checked:border-rose-400 peer-checked:bg-rose-50/60 peer-focus-visible:ring-2 peer-focus-visible:ring-rose-300 sm:flex-col sm:gap-1.5">
                <span className="text-2xl leading-none text-rose-600"><Icon name={c.icon} /></span>
                <span>
                  <span className="block font-semibold text-stone-900">{c.title}</span>
                  <span className="block text-xs leading-snug text-stone-500">{c.desc}</span>
                </span>
              </span>
            </label>
          ))}
        </div>
        <FieldErrors errors={errors.role} />
      </FormSection>

      <FormSection step={2} title="Thông tin cơ bản">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Tên hiển thị"
            name="displayName"
            required
            maxLength={60}
            defaultValue={v?.displayName ?? profile?.displayName ?? suggestedName ?? ""}
            errors={errors.displayName}
          />
          <label className="block">
            <span className="field-label">Đường dẫn trang cá nhân</span>
            <span className="flex items-center overflow-hidden rounded-xl">
              <span className="shrink-0 pr-1 text-sm text-stone-500">/studio/</span>
              <input
                name="username"
                required
                minLength={3}
                maxLength={30}
                pattern="[a-z0-9\-]+"
                defaultValue={v?.username ?? profile?.username ?? (suggestedName ? toSlug(suggestedName, 30) : "")}
                className="field-input"
                aria-invalid={!!errors.username?.length}
              />
            </span>
            <FieldErrors errors={errors.username} />
          </label>
          <Field
            label={role === "CLIENT" ? "Khu vực của bạn" : "Khu vực hoạt động"}
            name="location"
            maxLength={80}
            placeholder={role === "CLIENT" ? "Đà Nẵng" : "Hà Nội · nhận chụp toàn quốc"}
            defaultValue={v?.location ?? profile?.location ?? ""}
            errors={errors.location}
          />
          <Field
            label="Số Zalo liên hệ"
            name="contactZalo"
            inputMode="tel"
            maxLength={20}
            placeholder="09xx xxx xxx"
            defaultValue={v?.contactZalo ?? profile?.contactZalo ?? ""}
            errors={errors.contactZalo}
          />
        </div>
      </FormSection>

      <FormSection step={3} title={`${copy.tags} & giới thiệu`} hint={copy.tagsHint}>
        <fieldset>
          <legend className="field-label">
            {copy.tags} <span className="font-normal text-stone-500">· đã chọn {picked}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {roleTags.map((t) => {
              const on = tags.has(t.value);
              return (
                <button
                  key={t.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleTag(t.value)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                    on ? "border-transparent bg-gradient-to-r from-rose-500 to-orange-400 text-white shadow-sm" : "border-stone-200 bg-white text-stone-600 hover:border-rose-300 hover:text-rose-600"
                  }`}
                >
                  {on ? "✓ " : "+ "}
                  {t.label}
                </button>
              );
            })}
          </div>
          {/* Chỉ gửi thẻ của vai trò đang chọn */}
          {roleTags.filter((t) => tags.has(t.value)).map((t) => (
            <input key={t.value} type="hidden" name="specialties" value={t.value} />
          ))}
        </fieldset>
        <TextArea
          label={copy.bio}
          name="bio"
          rows={6}
          maxLength={1500}
          placeholder={copy.bioPlaceholder}
          defaultValue={v?.bio ?? profile?.bio ?? ""}
          errors={errors.bio}
        />
      </FormSection>

      <FormSection step={4} title="Liên kết cá nhân" hint="Hiện thành nút trên trang của bạn. Với Instagram / TikTok chỉ cần gõ @tên tài khoản.">
        <div className="grid gap-3 sm:grid-cols-2">
          {LINK_KINDS.map((k) => {
            const m = LINK_META[k];
            const field = m.field as "websiteUrl" | "instagramUrl" | "facebookUrl" | "tiktokUrl";
            return (
              <label key={k} className="block">
                <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-stone-600">
                  <SocialIcon kind={k} className="h-4 w-4" /> {m.label}
                </span>
                <input
                  name={field}
                  maxLength={300}
                  placeholder={m.placeholder}
                  defaultValue={v?.[field] ?? profile?.[field] ?? ""}
                  className="field-input text-sm"
                  aria-invalid={!!errors[field]?.length}
                  autoComplete="url"
                  inputMode="url"
                />
                <FieldErrors errors={errors[field]} />
              </label>
            );
          })}
        </div>
      </FormSection>

      <FormSection step={5} title="Hiển thị">
        <Toggle
          name="isPublic"
          label="Công khai trang cá nhân"
          hint={
            role === "CLIENT"
              ? "Bật để thợ chụp, họa sĩ thấy nhu cầu của bạn ở mục “Khách tìm thợ”."
              : "Tắt thì chỉ bạn xem được trang /studio của mình; album PIN vẫn trả khách được."
          }
          defaultChecked={isPublic}
        />
      </FormSection>

      {/* Thanh lưu dính đáy màn hình để không phải cuộn tìm nút */}
      <div className="above-tabbar sticky bottom-3 z-10 flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-stone-200 bg-white/90 p-2 shadow-lg backdrop-blur sm:gap-3 sm:p-3">
        {(state.ok || state.error) && (
          <div className="mr-auto min-w-0 px-1">
            <FormMessage message={state.ok ? "Đã lưu hồ sơ." : state.error} ok={state.ok} />
          </div>
        )}
        <SubmitButton className="w-full sm:w-auto">{profile ? "Lưu hồ sơ" : role === "CLIENT" ? "Tạo hồ sơ khách hàng" : "Tạo Studio"}</SubmitButton>
      </div>
    </form>
  );
}

/** Tạo album: slug tự sinh từ tên (không dấu) cho tới khi người dùng tự sửa slug */
export function CreateAlbumForm() {
  const [state, action] = useActionState<StudioActionState, FormData>(createStudioAlbum, {});
  const errors = state.fieldErrors ?? {};
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [visibility, setVisibility] = useState<Visibility>("PRIVATE");

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Tên album"
          name="title"
          required
          maxLength={80}
          placeholder="Ảnh cưới Minh & Lan"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugEdited) setSlug(toSlug(e.target.value));
          }}
          errors={errors.title}
        />
        <Field
          label="Đường dẫn (slug)"
          name="slug"
          required
          maxLength={60}
          pattern="[a-z0-9\-]+"
          value={slug}
          onChange={(e) => {
            setSlugEdited(true);
            setSlug(slugInput(e.target.value));
          }}
          hint="Tự tạo từ tên album"
          errors={errors.slug}
        />
      </div>
      <TextArea label="Mô tả" name="description" rows={2} maxLength={400} defaultValue={state.values?.description ?? ""} errors={errors.description} />
      <VisibilityPicker value={visibility} onChange={setVisibility} />
      {visibility === "PASSCODE" && (
        <Field
          label="Mã PIN cho khách"
          name="passcode"
          required
          minLength={4}
          maxLength={32}
          autoComplete="off"
          placeholder="Tối thiểu 4 ký tự"
          errors={errors.passcode}
        />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Toggle name="watermarkPreview" label="Đóng watermark ảnh xem trước" hint="Dùng logo PNG trong hồ sơ Studio" defaultChecked />
        <Toggle name="allowDownload" label="Cho phép tải bản gốc" hint="Chỉ với ảnh đã lưu kèm bản gốc" />
        <Toggle name="allowProofing" label="Cho khách chọn ảnh" hint="Khách bấm chọn ảnh và ghi chú chỉnh sửa" />
      </div>
      <FormMessage message={state.error} />
      <SubmitButton>Tạo album</SubmitButton>
    </form>
  );
}

type AlbumSettings = {
  id: string;
  visibility: Visibility;
  hasPasscode: boolean;
  watermarkPreview: boolean;
  allowDownload: boolean;
  allowProofing: boolean;
  pickLimit: number | null;
  unlockPriceVnd: number | null;
};

/** Đổi nhanh quyền xem album và các tùy chọn trả ảnh */
export function AlbumSettingsForm({ album, paymentReady }: { album: AlbumSettings; paymentReady: boolean }) {
  const [state, action] = useActionState<StudioActionState, FormData>(updateAlbumVisibility.bind(null, album.id), {});
  const [visibility, setVisibility] = useState<Visibility>(album.visibility);

  return (
    <form action={action} className="space-y-4">
      <VisibilityPicker value={visibility} onChange={setVisibility} />
      {visibility === "PASSCODE" && (
        <Field
          label={album.hasPasscode ? "Đổi mã PIN" : "Mã PIN cho khách"}
          name="passcode"
          minLength={4}
          maxLength={32}
          autoComplete="off"
          required={!album.hasPasscode}
          placeholder={album.hasPasscode ? "Để trống để giữ mã cũ" : "Tối thiểu 4 ký tự"}
        />
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Toggle
          name="watermarkPreview"
          label="Đóng watermark ảnh xem trước"
          hint="Áp dụng cho ảnh tải lên từ giờ"
          defaultChecked={album.watermarkPreview}
        />
        <Toggle name="allowDownload" label="Cho tải bản gốc miễn phí" defaultChecked={album.allowDownload} />
        <Toggle
          name="allowProofing"
          label="Cho khách chọn ảnh"
          hint="Khách bấm chọn ảnh và ghi chú chỉnh sửa, bạn xem danh sách bên dưới"
          defaultChecked={album.allowProofing}
        />
      </div>
      <Field
        label="Mỗi khách chọn tối đa (ảnh)"
        name="pickLimit"
        inputMode="numeric"
        maxLength={4}
        placeholder="Để trống nếu không giới hạn"
        defaultValue={album.pickLimit ? String(album.pickLimit) : ""}
        hint="Theo số ảnh trong gói của khách, VD 60. Khách thấy “Đã chọn 12/60” và không chọn quá được."
      />
      <Field
        label="Giá mở khóa tải bản gốc (đồng)"
        name="unlockPriceVnd"
        inputMode="numeric"
        maxLength={12}
        placeholder="Để trống nếu không bán"
        defaultValue={album.unlockPriceVnd ? String(album.unlockPriceVnd) : ""}
        hint={
          paymentReady
            ? "Khách chuyển khoản VietQR, tiền về thì trình duyệt của khách tự được tải bản gốc. Chỉ áp dụng khi tắt “tải miễn phí”."
            : "Trang chưa cấu hình tài khoản nhận tiền nên khách chưa mua được (quản trị viên cài ở /admin/cai-dat)."
        }
      />
      <FormMessage message={state.ok ? "Đã lưu cài đặt album." : state.error} ok={state.ok} />
      <SubmitButton>Lưu cài đặt</SubmitButton>
    </form>
  );
}
