import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicWedding } from "@/lib/public-data";
import { PLANS } from "@/lib/plans";
import { formatWeddingDate } from "@/lib/dates";
import { getTemplate } from "@/templates";
import { Invitation } from "@/templates/Invitation";
import { RsvpForm } from "./RsvpForm";
import { WishForm } from "./WishForm";

// Mỗi thiệp có slug riêng nên không prerender được; dữ liệu đã được cache trong getPublicWedding nên render vẫn nhanh.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/thiep/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const wedding = await getPublicWedding(slug);
  if (!wedding) return {};
  const title = `Thiệp cưới ${wedding.groomName} & ${wedding.brideName}`;
  const description = `Trân trọng kính mời bạn đến dự lễ thành hôn vào ${formatWeddingDate(wedding.eventDate)} tại ${wedding.venueName}.`;
  return { title, description, openGraph: { title, description }, robots: { index: false } };
}

export default async function PublicInvitationPage({ params, searchParams }: PageProps<"/thiep/[slug]">) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const wedding = await getPublicWedding(slug);
  if (!wedding) notFound();

  // Link mời riêng: /thiep/{slug}?khach=Anh%20Nam
  const rawGuest = query.khach;
  const guestName = (Array.isArray(rawGuest) ? rawGuest[0] : rawGuest)?.trim().slice(0, 60) || undefined;
  const plan = PLANS[wedding.plan];

  return (
    <Invitation
      template={getTemplate(wedding.templateId)}
      data={wedding}
      guestName={guestName}
      showBranding={plan.branding}
      showGiftBox={plan.giftBox}
      rsvp={<RsvpForm slug={wedding.slug} guestName={guestName} />}
      wishForm={<WishForm slug={wedding.slug} guestName={guestName} />}
    />
  );
}
