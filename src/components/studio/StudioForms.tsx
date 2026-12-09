"use client";

import { useActionState, useState } from "react";
import {
  createStudioAlbum,
  saveCreatorProfile,
  updateAlbumVisibility,
  type StudioActionState,
} from "@/app/actions/studio";
import { Field, FieldErrors, FormMessage, SubmitButton, TextArea } from "@/components/ui";
import { STUDIO_SPECIALTIES } from "@/lib/studio-tags";
import { LINK_KINDS, LINK_META } from "@/lib/studio-links";
import { SocialIcon } from "./SocialLinks";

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

const VISIBILITY_OPTIONS: { value: Visibility; icon: string; label: string; hint: string }[] = [
  { value: "PUBLIC", icon: "🌐", label: "Công khai", hint: "Ai cũng xem được, hiện trên trang cá nhân và Khám phá" },
  { value: "PASSCODE", icon: "🔑", label: "Khóa PIN", hint: "Gửi link + mã PIN cho khách để trả ảnh" },
  { value: "PRIVATE", icon: "🔒", label: "Riêng tư", hint: "Chỉ bạn xem được" },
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
              {o.icon} {o.label}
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
  role: "PHOTOGRAPHER" | "ARTIST";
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

/** Tạo / sửa hồ sơ Studio (username là đường dẫn /studio/{username}) */
export function StudioProfileForm({ profile, suggestedName }: { profile: ProfileInput; suggestedName?: string }) {
  const [state, action] = useActionState<StudioActionState, FormData>(saveCreatorProfile, {});
  const v = state.values;
  const errors = state.fieldErrors ?? {};
  const specialties = v ? v.specialties.split(",").filter(Boolean) : (profile?.specialties ?? []);
  const isPublic = v ? v.isPublic === "on" : (profile?.isPublic ?? true);
  const role = v?.role ?? profile?.role ?? "PHOTOGRAPHER";

  return (
    <form action={action} className="space-y-4">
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
      </div>

      <fieldset>
        <legend className="field-label">Bạn là</legend>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["PHOTOGRAPHER", "📷 Nhiếp ảnh gia"],
              ["ARTIST", "🎨 Họa sĩ"],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="cursor-pointer">
              <input type="radio" name="role" value={value} defaultChecked={role === value} className="peer sr-only" />
              <span className="inline-block rounded-full border border-stone-200 bg-white px-4 py-1.5 text-sm font-semibold text-stone-600 transition peer-checked:border-rose-400 peer-checked:bg-rose-50 peer-checked:text-rose-600 peer-focus-visible:ring-2 peer-focus-visible:ring-rose-400">
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="field-label">Chuyên môn</legend>
        <div className="flex flex-wrap gap-2">
          {STUDIO_SPECIALTIES.map((s) => (
            <label key={s.value} className="cursor-pointer">
              <input type="checkbox" name="specialties" value={s.value} defaultChecked={specialties.includes(s.value)} className="peer sr-only" />
              <span className="inline-block rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-600 transition peer-checked:border-rose-400 peer-checked:bg-rose-50 peer-checked:text-rose-600 peer-focus-visible:ring-2 peer-focus-visible:ring-rose-400">
                {s.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <TextArea
        label="Giới thiệu (phong cách, kinh nghiệm, dịch vụ, bảng giá…)"
        name="bio"
        rows={6}
        maxLength={1500}
        placeholder="Mình là nhiếp ảnh gia cưới 6 năm kinh nghiệm, theo phong cách tự nhiên, ánh sáng mềm…"
        defaultValue={v?.bio ?? profile?.bio ?? ""}
        errors={errors.bio}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Khu vực hoạt động"
          name="location"
          maxLength={80}
          placeholder="Hà Nội · nhận chụp toàn quốc"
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

      <fieldset>
        <legend className="field-label">Liên kết cá nhân</legend>
        <p className="-mt-0.5 mb-2 text-xs text-stone-500">Hiện thành nút trên trang Studio. Với Instagram / TikTok chỉ cần gõ @tên tài khoản.</p>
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
      </fieldset>
      <Toggle name="isPublic" label="Công khai trang cá nhân" hint="Tắt thì chỉ bạn xem được trang /studio của mình; album PIN vẫn trả khách được." defaultChecked={isPublic} />

      <FormMessage message={state.ok ? "Đã lưu hồ sơ Studio." : state.error} ok={state.ok} />
      <SubmitButton>{profile ? "Lưu hồ sơ" : "Tạo Studio"}</SubmitButton>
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
