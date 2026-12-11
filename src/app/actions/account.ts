"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { formToObject, invalid, type FormState } from "@/lib/validation";
import { getSiteLang } from "@/lib/site-lang-server";
import { stateIn } from "@/lib/site-messages";

const accountSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập họ tên").max(80, "Họ tên tối đa 80 ký tự"),
});

/** Đổi tên hiển thị của tài khoản (tên hiện ở bình luận, header khu quản lý) */
export async function updateAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  return stateIn(await getSiteLang(), await save(formData));
}

async function save(formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = formToObject(formData);
  const parsed = accountSchema.safeParse(raw);
  if (!parsed.success) return invalid(z.flattenError(parsed.error).fieldErrors, raw);
  await db.user.update({ where: { id: user.id }, data: { name: parsed.data.name } });
  refresh();
  return { ok: true, message: "Đã lưu", values: { name: parsed.data.name } };
}
