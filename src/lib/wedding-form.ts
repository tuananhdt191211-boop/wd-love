import type { Wedding } from "@/generated/prisma/client";
import { DEFAULT_TEMPLATE_ID } from "@/templates";
import { toVietnamInputValue } from "./dates";
import { timelineToText } from "./timeline";

/** Giá trị form tạo/sửa thiệp: tất cả là chuỗi, đúng như trong <input> */
export const WEDDING_FORM_FIELDS = [
  "templateId",
  "groomName",
  "brideName",
  "eventDate",
  "venueName",
  "venueAddress",
  "mapUrl",
  "message",
  "groomFather",
  "groomMother",
  "groomFamilyAddress",
  "brideFather",
  "brideMother",
  "brideFamilyAddress",
  "dressCode",
  "dressColors",
  "eventTitle",
  "coupleStory",
  "timeline",
  "groomBankBin",
  "groomBankAccount",
  "groomBankHolder",
  "brideBankBin",
  "brideBankAccount",
  "brideBankHolder",
] as const;

export type WeddingFormValues = Record<(typeof WEDDING_FORM_FIELDS)[number], string>;

export function emptyWeddingForm(): WeddingFormValues {
  const values = Object.fromEntries(WEDDING_FORM_FIELDS.map((k) => [k, ""])) as WeddingFormValues;
  values.templateId = DEFAULT_TEMPLATE_ID;
  values.timeline = "17:30 Đón khách\n18:00 Làm lễ\n18:30 Khai tiệc";
  values.eventTitle = "Lễ Thành Hôn";
  return values;
}

export function weddingToForm(w: Wedding): WeddingFormValues {
  const values = emptyWeddingForm();
  for (const k of WEDDING_FORM_FIELDS) {
    const v = w[k];
    if (typeof v === "string") values[k] = v;
  }
  values.eventDate = toVietnamInputValue(w.eventDate);
  values.timeline = timelineToText(w.timeline);
  values.dressColors = w.dressColors.join(",");
  return values;
}
