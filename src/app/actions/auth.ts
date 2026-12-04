"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { clientIp, hit, reset } from "@/lib/rate-limit";
import { createSession, deleteSession } from "@/lib/session";
import { formToObject, invalid, loginSchema, signupSchema, type FormState } from "@/lib/validation";

const NO_PASSWORD = ["password"];
const LOGIN_LIMIT = 8; // lần thử sai
const LOGIN_WINDOW = 15 * 60_000; // trong 15 phút

export async function signup(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formToObject(formData);
  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) return invalid(z.flattenError(parsed.error).fieldErrors, raw, NO_PASSWORD);

  if (!hit(`signup:${await clientIp()}`, 10, 60 * 60_000)) {
    return { ...invalid({}, raw, NO_PASSWORD), message: "Bạn thao tác quá nhiều, vui lòng thử lại sau." };
  }

  const { name, email, password } = parsed.data;
  const exists = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (exists) return invalid({ email: ["Email này đã được đăng ký"] }, raw, NO_PASSWORD);

  const user = await db.user.create({
    data: { name, email, passwordHash: await bcrypt.hash(password, 10) },
    select: { id: true },
  });
  await createSession(user.id);
  redirect("/quan-ly");
}

/**
 * Kiểm tra email + mật khẩu, có giới hạn số lần sai theo IP và theo email.
 * Trả về user hoặc thông báo lỗi (không nói rõ sai email hay mật khẩu).
 */
async function checkCredentials(email: string, password: string, scope: string) {
  const ipKey = `${scope}:ip:${await clientIp()}`;
  const emailKey = `${scope}:email:${email}`;
  if (!hit(ipKey, LOGIN_LIMIT * 3, LOGIN_WINDOW) || !hit(emailKey, LOGIN_LIMIT, LOGIN_WINDOW)) {
    return { error: "Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút." } as const;
  }
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "Email hoặc mật khẩu không đúng" } as const;
  }
  reset(emailKey);
  return { user } as const;
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formToObject(formData);
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return invalid(z.flattenError(parsed.error).fieldErrors, raw, NO_PASSWORD);

  const result = await checkCredentials(parsed.data.email, parsed.data.password, "login");
  if ("error" in result) return { ...invalid({}, raw, NO_PASSWORD), message: result.error };
  if (result.user.blockedAt) {
    return { ...invalid({}, raw, NO_PASSWORD), message: "Tài khoản đã bị khóa. Vui lòng liên hệ hỗ trợ." };
  }
  await createSession(result.user.id);
  redirect("/quan-ly");
}

/** Đăng nhập khu quản trị: chỉ tài khoản có role ADMIN (tạo bằng `npm run admin:create`). */
export async function adminLogin(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formToObject(formData);
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return invalid(z.flattenError(parsed.error).fieldErrors, raw, NO_PASSWORD);

  const result = await checkCredentials(parsed.data.email, parsed.data.password, "admin");
  // Không cho biết tài khoản có tồn tại hay không phải admin
  const user = "user" in result ? result.user : null;
  if (!user || user.role !== "ADMIN" || user.blockedAt) {
    const limited = "error" in result && result.error?.startsWith("Đăng nhập sai quá");
    return { ...invalid({}, raw, NO_PASSWORD), message: limited ? result.error : "Thông tin đăng nhập không hợp lệ" };
  }
  await createSession(user.id);
  redirect("/admin");
}

export async function logout() {
  await deleteSession();
  redirect("/");
}

export async function adminLogout() {
  await deleteSession();
  redirect("/admin/dang-nhap");
}
