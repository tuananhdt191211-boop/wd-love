"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { getMyWedding, requireUser } from "@/lib/dal";
import { PLANS } from "@/lib/plans";
import { weddingSlug } from "@/lib/slug";
import { formToObject, invalid, rsvpSchema, weddingSchema, wishSchema, type FormState } from "@/lib/validation";
import { getTemplate } from "@/templates";
import { weddingTag } from "@/lib/public-data";
import { MOMENTS_TAG } from "@/lib/moments";
import { deleteFolder } from "@/lib/storage";

function checkTemplateAllowed(
  templateId: string,
  plan: keyof typeof PLANS,
  raw: Record<string, string>,
): FormState | null {
  if (getTemplate(templateId).premium && !PLANS[plan].premiumTemplates) {
    return invalid({ templateId: ["Mẫu này thuộc gói Premium. Hãy nâng cấp để sử dụng."] }, raw);
  }
  return null;
}

export async function createWedding(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = formToObject(formData);
  const parsed = weddingSchema.safeParse(raw);
  if (!parsed.success) return invalid(z.flattenError(parsed.error).fieldErrors, raw);

  // Đám cưới mới luôn bắt đầu ở gói Miễn phí
  const denied = checkTemplateAllowed(parsed.data.templateId, "FREE", raw);
  if (denied) return denied;

  const wedding = await db.wedding.create({
    data: {
      ...parsed.data,
      ownerId: user.id,
      slug: weddingSlug(parsed.data.groomName, parsed.data.brideName),
    },
    select: { id: true },
  });
  redirect(`/quan-ly/${wedding.id}`);
}

export async function updateWedding(
  weddingId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const wedding = await getMyWedding(weddingId); // kiểm tra quyền sở hữu
  const raw = formToObject(formData);
  const parsed = weddingSchema.safeParse(raw);
  if (!parsed.success) return invalid(z.flattenError(parsed.error).fieldErrors, raw);

  const denied = checkTemplateAllowed(parsed.data.templateId, wedding.plan, raw);
  if (denied) return denied;

  await db.wedding.update({ where: { id: wedding.id }, data: parsed.data });
  updateTag(weddingTag(wedding.slug));
  return { ok: true, message: "Đã lưu thay đổi", values: raw };
}

export async function deleteWedding(weddingId: string) {
  const wedding = await getMyWedding(weddingId);
  await db.wedding.delete({ where: { id: wedding.id } });
  await deleteFolder(wedding.id);
  updateTag(weddingTag(wedding.slug));
  updateTag(MOMENTS_TAG);
  redirect("/quan-ly");
}

export async function submitRsvp(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formToObject(formData);
  const parsed = rsvpSchema.safeParse(raw);
  if (!parsed.success) return invalid(z.flattenError(parsed.error).fieldErrors, raw);

  const wedding = await db.wedding.findFirst({ where: { slug, hiddenAt: null }, select: { id: true } });
  if (!wedding) return { message: "Thiệp không tồn tại" };

  const data = parsed.data;
  await db.rsvp.create({
    data: {
      ...data,
      weddingId: wedding.id,
      guestCount: data.attendance === "DECLINED" ? 0 : data.guestCount,
    },
  });
  return { ok: true, message: "Cảm ơn bạn đã phản hồi! 💐" };
}

export async function submitWish(slug: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const raw = formToObject(formData);
  const parsed = wishSchema.safeParse(raw);
  if (!parsed.success) return invalid(z.flattenError(parsed.error).fieldErrors, raw);

  const wedding = await db.wedding.findFirst({ where: { slug, hiddenAt: null }, select: { id: true } });
  if (!wedding) return { message: "Thiệp không tồn tại" };

  await db.wish.create({ data: { ...parsed.data, weddingId: wedding.id } });
  updateTag(weddingTag(slug));
  return { ok: true, message: "Cảm ơn lời chúc của bạn! 💕" };
}

/** Chủ thiệp ẩn/hiện một lời chúc trong sổ lưu bút */
export async function toggleWishHidden(weddingId: string, wishId: string) {
  const wedding = await getMyWedding(weddingId);
  const wish = await db.wish.findFirst({ where: { id: wishId, weddingId: wedding.id } });
  if (!wish) return;
  await db.wish.update({ where: { id: wish.id }, data: { hidden: !wish.hidden } });
  updateTag(weddingTag(wedding.slug));
}
