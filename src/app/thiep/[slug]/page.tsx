import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isAlbumStyle } from "@/lib/album";
import { getPublicWedding } from "@/lib/public-data";
import { PLANS } from "@/lib/plans";
import { formatWeddingDate } from "@/lib/dates";
import { eventsFor, sideFromParam } from "@/lib/events";
import { getTemplate } from "@/templates";
import { Invitation } from "@/templates/Invitation";
import { RsvpForm } from "./RsvpForm";
import { SongRequestForm } from "./SongRequestForm";
import { WishForm } from "./WishForm";

// Mỗi thiệp có slug riêng nên không prerender được; dữ liệu đã được cache trong getPublicWedding nên render vẫn nhanh.
export const instant = false;

/** ?ben=nha-trai | nha-gai: link mời riêng cho khách một bên (khi hai họ tổ chức lễ khác ngày, khác nơi) */
const sideOf = (v: string | string[] | undefined) => sideFromParam(Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ params, searchParams }: PageProps<"/thiep/[slug]">): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const wedding = await getPublicWedding(slug);
  if (!wedding) return {};
  // Ảnh xem trước khi gửi link (Zalo, Facebook) ghi đúng lễ của bên khách
  const { primary } = eventsFor(wedding, sideOf(query.ben));
  const title = `Thiệp cưới ${wedding.groomName} & ${wedding.brideName}`;
  const description = `Trân trọng kính mời bạn đến dự ${primary.title.toLowerCase()} vào ${formatWeddingDate(primary.date)} tại ${primary.venueName}.`;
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
      side={sideOf(query.ben)}
      guestName={guestName}
      showBranding={plan.branding}
      showGiftBox={plan.giftBox}
      rsvp={<RsvpForm slug={wedding.slug} guestName={guestName} />}
      wishForm={<WishForm slug={wedding.slug} guestName={guestName} />}
      songRequestForm={wedding.songRequests ? <SongRequestForm slug={wedding.slug} guestName={guestName} /> : undefined}
      shuffleMusic={wedding.musicShuffle}
      album={{ style: isAlbumStyle(wedding.albumStyle) ? wedding.albumStyle : "auto", seconds: wedding.albumSeconds }}
    />
  );
}
