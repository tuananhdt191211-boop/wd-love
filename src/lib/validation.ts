import { z } from "zod";
import { parseVietnamDateTime } from "./dates";
import { isTemplateId } from "@/templates";
import { parseTimeline } from "./timeline";
import { isBankBin } from "./vietqr";

const required = (label: string, max = 120) =>
  z.string().trim().min(1, `Vui lòng nhập ${label}`).max(max, `${label} quá dài`);

/** Trường không bắt buộc: thiếu hoặc rỗng -> null */
const optional = (max: number, label = "Nội dung") =>
  z
    .string()
    .default("")
    .transform((v) => v.trim())
    .pipe(z.string().max(max, `${label} quá dài (tối đa ${max} ký tự)`))
    .transform((v) => v || null);

// Tài khoản nhận mừng cưới (chú rể/cô dâu); bỏ trống = không dùng
const bankBin = () =>
  z
    .string()
    .default("")
    .refine((v) => v === "" || isBankBin(v), "Ngân hàng không hợp lệ")
    .transform((v) => v || null);
const bankAccount = () =>
  optional(19).refine((v) => v === null || /^[0-9]{6,19}$/.test(v), "Số tài khoản chỉ gồm 6–19 chữ số");
const bankHolder = () => optional(60).transform((v) => v?.toUpperCase() ?? null);

export const signupSchema = z.object({
  name: required("họ tên", 80),
  email: z.email("Email không hợp lệ").trim().toLowerCase(),
  password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(100),
});

export const loginSchema = z.object({
  email: z.email("Email không hợp lệ").trim().toLowerCase(),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

const weddingBase = z.object({
  templateId: z.string().refine(isTemplateId, "Mẫu thiệp không tồn tại"),
  groomName: required("tên chú rể", 60),
  brideName: required("tên cô dâu", 60),
  eventDate: z
    .string()
    .transform((v, ctx) => {
      const d = parseVietnamDateTime(v);
      if (!d) {
        ctx.addIssue({ code: "custom", message: "Vui lòng chọn ngày giờ tổ chức" });
        return z.NEVER;
      }
      return d;
    }),
  venueName: required("tên địa điểm", 120),
  venueAddress: required("địa chỉ", 250),
  mapUrl: optional(500).refine(
    (v) => v === null || /^https?:\/\//.test(v),
    "Link bản đồ phải bắt đầu bằng http:// hoặc https://",
  ),
  message: optional(1000),

  groomFather: optional(80),
  groomMother: optional(80),
  groomFamilyAddress: optional(200),
  brideFather: optional(80),
  brideMother: optional(80),
  brideFamilyAddress: optional(200),

  dressCode: optional(200),
  dressColors: z
    .string()
    .default("")
    .transform((v) =>
      v
        .split(",")
        .map((c) => c.trim().toLowerCase())
        .filter((c) => /^#[0-9a-f]{6}$/.test(c))
        .slice(0, 6),
    ),
  eventTitle: z
    .string()
    .default("")
    .transform((v) => v.trim() || "Lễ Thành Hôn")
    .pipe(z.string().max(40, "Tên lễ quá dài")),
  coupleStory: optional(800),
  timeline: z.string().default("").pipe(z.string().max(2000, "Lịch trình quá dài")).transform(parseTimeline),

  groomBankBin: bankBin(),
  groomBankAccount: bankAccount(),
  groomBankHolder: bankHolder(),
  brideBankBin: bankBin(),
  brideBankAccount: bankAccount(),
  brideBankHolder: bankHolder(),
});

export const weddingSchema = weddingBase.superRefine((d, ctx) => {
  const sides = [
    ["groom", d.groomBankBin, d.groomBankAccount],
    ["bride", d.brideBankBin, d.brideBankAccount],
  ] as const;
  for (const [p, bin, account] of sides) {
    if (account && !bin) ctx.addIssue({ code: "custom", path: [`${p}BankBin`], message: "Vui lòng chọn ngân hàng" });
    if (bin && !account)
      ctx.addIssue({ code: "custom", path: [`${p}BankAccount`], message: "Vui lòng nhập số tài khoản" });
  }
});

export const wishSchema = z.object({
  name: required("tên của bạn", 60),
  message: required("lời chúc", 500),
});

export const rsvpSchema = z.object({
  name: required("họ tên", 80),
  phone: optional(20),
  attendance: z.enum(["ATTENDING", "DECLINED", "MAYBE"], "Vui lòng chọn"),
  guestCount: z.coerce.number().int().min(1, "Ít nhất 1 người").max(20, "Tối đa 20 người"),
  note: optional(500),
});

export type FormState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
  ok?: boolean;
  /** Giá trị người dùng đã nhập, trả lại để form không bị xóa trắng khi có lỗi (React tự reset form sau action) */
  values?: Record<string, string>;
};

/** Trả lỗi kèm giá trị đã nhập (bỏ các trường nhạy cảm như mật khẩu) */
export function invalid(
  fieldErrors: FormState["errors"],
  raw: Record<string, string>,
  omit: string[] = [],
): FormState {
  const values = Object.fromEntries(Object.entries(raw).filter(([k]) => !omit.includes(k)));
  return { errors: fieldErrors, values, message: "Vui lòng kiểm tra lại các ô báo lỗi." };
}

export function formToObject(formData: FormData) {
  return Object.fromEntries(
    [...formData.entries()].filter(([k]) => !k.startsWith("$ACTION")).map(([k, v]) => [k, String(v)]),
  );
}
