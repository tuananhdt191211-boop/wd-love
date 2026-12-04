"use server";

import { updateTag } from "next/cache";
import { db } from "@/lib/db";
import { getMyWedding } from "@/lib/dal";
import { MOMENTS_TAG } from "@/lib/moments";
import { weddingTag } from "@/lib/public-data";
import { deleteFile } from "@/lib/storage";
import { deletePhotoFiles } from "@/lib/uploads";

async function myPhoto(weddingId: string, photoId: string) {
  const wedding = await getMyWedding(weddingId);
  const photo = await db.photo.findFirst({ where: { id: photoId, weddingId: wedding.id } });
  return photo ? { wedding, photo } : null;
}

/** Ảnh bìa = ảnh đứng đầu: đưa ảnh này lên đầu danh sách */
export async function setCoverPhoto(weddingId: string, photoId: string) {
  const found = await myPhoto(weddingId, photoId);
  if (!found) return;
  const first = await db.photo.findFirst({
    where: { weddingId: found.wedding.id },
    orderBy: { sortOrder: "asc" },
    select: { sortOrder: true },
  });
  await db.photo.update({ where: { id: photoId }, data: { sortOrder: (first?.sortOrder ?? 0) - 1 } });
  updateTag(weddingTag(found.wedding.slug));
}

export async function deletePhoto(weddingId: string, photoId: string) {
  const found = await myPhoto(weddingId, photoId);
  if (!found) return;
  await db.photo.delete({ where: { id: photoId } });
  const { wedding } = found;
  if (wedding.groomPhotoId === photoId || wedding.bridePhotoId === photoId) {
    await db.wedding.update({
      where: { id: wedding.id },
      data: {
        groomPhotoId: wedding.groomPhotoId === photoId ? null : undefined,
        bridePhotoId: wedding.bridePhotoId === photoId ? null : undefined,
      },
    });
  }
  await deletePhotoFiles(found.photo.storageKey);
  updateTag(weddingTag(found.wedding.slug));
  if (found.photo.shareStatus === "APPROVED") updateTag(MOMENTS_TAG);
}

export async function removeMusic(weddingId: string) {
  const wedding = await getMyWedding(weddingId);
  if (!wedding.musicKey) return;
  await db.wedding.update({ where: { id: wedding.id }, data: { musicKey: null } });
  await deleteFile(wedding.musicKey);
  updateTag(weddingTag(wedding.slug));
}

/** Chọn ảnh chân dung cho mục cô dâu & chú rể (bấm lại lần nữa để bỏ chọn) */
export async function setPortrait(weddingId: string, photoId: string, role: "groom" | "bride") {
  const found = await myPhoto(weddingId, photoId);
  if (!found) return;
  const field = role === "groom" ? "groomPhotoId" : "bridePhotoId";
  const current = found.wedding[field];
  await db.wedding.update({
    where: { id: found.wedding.id },
    data: { [field]: current === photoId ? null : photoId },
  });
  updateTag(weddingTag(found.wedding.slug));
}
