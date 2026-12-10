import { CREATE_HREF } from "@/lib/auth-redirect";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { InvitationPhoto } from "@/lib/media";
import { createHrefIn, hrefIn, type SiteLang } from "@/lib/site-lang";
import { SiteLangSwitch } from "@/components/site/SiteLangSwitch";
import { TEMPLATES, getTemplate, isTemplateId, type Template } from "@/templates";
import { Invitation, type InvitationData } from "@/templates/Invitation";
import { SongRequestForm } from "@/app/thiep/[slug]/SongRequestForm";
import { Icon } from "@/components/MenuIcon";

/*
 * Xem thử một mẫu thiệp với dữ liệu minh họa: /mau-thiep/[id] (tiếng Việt) và /en/mau-thiep/[id] (thiệp và dữ liệu mẫu bằng tiếng Anh).
 */

/** Dữ liệu minh họa (tên, ngân hàng... đều là giả) */
const SAMPLE: InvitationData = {
  groomName: "Minh Khang",
  brideName: "Thu Hà",
  eventTitle: "Lễ Thành Hôn",
  eventDate: new Date("2027-12-20T18:00:00+07:00"),
  venueName: "Trung tâm Tiệc cưới Hoa Sen",
  venueAddress: "123 Đường Lê Lợi, Quận 1, TP. Hồ Chí Minh",
  mapUrl: null,
  message: "Sự hiện diện của quý khách là niềm vinh hạnh cho gia đình chúng tôi.",
  coupleStory:
    "Từ hai người xa lạ, chúng mình đã cùng nhau đi qua bao mùa mưa nắng. Và giờ đây, chúng mình chọn nắm tay nhau về chung một nhà. Hẹn gặp bạn trong ngày vui nhất của tụi mình nhé!",
  groomFather: "Nguyễn Văn An",
  groomMother: "Trần Thị Bình",
  groomFamilyAddress: "Quận 3, TP. Hồ Chí Minh",
  brideFather: "Lê Văn Cường",
  brideMother: "Phạm Thị Dung",
  brideFamilyAddress: "TP. Biên Hòa, Đồng Nai",
  dressCode: "Rất vui nếu bạn diện trang phục theo bảng màu dưới đây",
  dressColors: ["#f5efe2", "#a8c2a5", "#6d7650", "#c5a66d"],
  hotelName: "Khách sạn Bến Thành Riverside",
  hotelAddress: "Cách nơi tổ chức 5 phút đi bộ. Nhắn cô dâu chú rể để được giá ưu đãi.",
  hotelUrl: null,
  timeline: [
    { time: "17:30", title: "Đón khách" },
    { time: "18:00", title: "Làm lễ" },
    { time: "18:30", title: "Khai tiệc" },
    { time: "20:30", title: "Tiễn khách" },
  ],
  groomBankBin: "970436",
  groomBankAccount: "0123456789",
  groomBankHolder: "NGUYEN MINH KHANG",
  brideBankBin: "970422",
  brideBankAccount: "9876543210",
  brideBankHolder: "LE THU HA",
  wishes: [
    {
      id: "1",
      name: "Lan Anh",
      message: "Chúc hai bạn trăm năm hạnh phúc, sớm có thiên thần nhỏ nhé!",
      createdAt: new Date("2027-12-10T09:00:00+07:00"),
    },
    {
      id: "2",
      name: "Hoàng Nam",
      message: "Chúc mừng hạnh phúc! Hẹn gặp hai bạn ở tiệc cưới.",
      createdAt: new Date("2027-12-08T20:15:00+07:00"),
    },
  ],
  photos: [],
  groomPhotoId: "groom",
  bridePhotoId: "bride",
  tracks: [],
};

/** Ảnh minh họa trong public/mau (nguồn: public/mau/CREDITS.md) */
const SAMPLE_PHOTOS: InvitationPhoto[] = (
  [
    ["white", 1200, 1800],
    ["red", 1200, 1800],
    ["tea", 1800, 1204],
    ["letter", 1201, 1800],
    ["roses", 1800, 1200],
    ["bouquet", 1200, 1800],
    ["rings", 1440, 1800],
    ["groom", 1080, 1440],
    ["bride", 890, 1187],
  ] as const
).map(([id, width, height]) => ({ id, storageKey: `/mau/${id}`, width, height }));

/** Ảnh bìa hợp với từng bố cục: mẫu truyền thống dùng ảnh áo dài đỏ */
function samplePhotos(layout: Template["layout"]) {
  // Đôi ảnh: hai ảnh chân dung chú rể, cô dâu đứng cạnh nhau
  if (layout === "diptych") return [SAMPLE_PHOTOS[7], SAMPLE_PHOTOS[8], ...SAMPLE_PHOTOS.slice(0, 7)];
  if (layout !== "oriental" && layout !== "songhy" && layout !== "hyred") return SAMPLE_PHOTOS;
  return [SAMPLE_PHOTOS[1], SAMPLE_PHOTOS[0], ...SAMPLE_PHOTOS.slice(2)];
}

/** Dữ liệu minh họa bằng tiếng Anh (cùng tên cặp đôi, ngân hàng; chữ cặp đôi nhập viết bằng tiếng Anh) */
const SAMPLE_EN: InvitationData = {
  ...SAMPLE,
  venueName: "Lotus Wedding Center",
  venueAddress: "123 Le Loi Street, District 1, Ho Chi Minh City",
  message: "We would be honoured by your presence as we celebrate our wedding day.",
  coupleStory:
    "From two strangers, we have walked through so many seasons together. Now we have chosen to hold hands and build one home. See you on the happiest day of our lives!",
  groomFamilyAddress: "District 3, Ho Chi Minh City",
  brideFamilyAddress: "Bien Hoa City, Dong Nai",
  dressCode: "We would love to see you dressed in the colours below",
  hotelName: "Ben Thanh Riverside Hotel",
  hotelAddress: "A 5-minute walk from the venue. Message the couple for a special rate.",
  timeline: [
    { time: "17:30", title: "Guests arrive" },
    { time: "18:00", title: "Ceremony" },
    { time: "18:30", title: "Dinner" },
    { time: "20:30", title: "Farewell" },
  ],
  wishes: [
    { id: "1", name: "Lan Anh", message: "Wishing you a lifetime of love and happiness together!", createdAt: new Date("2027-12-10T09:00:00+07:00") },
    { id: "2", name: "James", message: "Congratulations! Can't wait to celebrate with you both.", createdAt: new Date("2027-12-08T20:15:00+07:00") },
  ],
};

const NAV_TEXT = {
  vi: { all: "Tất cả mẫu", prev: "Mẫu trước", next: "Mẫu sau", use: "Dùng mẫu này", loading: "Đang mở mẫu…" },
  en: { all: "All templates", prev: "Previous template", next: "Next template", use: "Use this template", loading: "Opening template…" },
};

export function PreviewFallback({ lang }: { lang: SiteLang }) {
  return (
    <>
      <div className="sticky top-0 z-40 flex h-[52px] items-center justify-center bg-stone-900/90 text-sm text-white/60">{NAV_TEXT[lang].loading}</div>
      <div className="min-h-dvh bg-stone-100" />
    </>
  );
}

export async function TemplatePreview({ params, lang }: { params: Promise<{ id: string }>; lang: SiteLang }) {
  const { id } = await params;
  const t = NAV_TEXT[lang];
  const base = hrefIn(lang, "/mau-thiep");
  if (!isTemplateId(id)) notFound();
  const template = getTemplate(id);
  const i = TEMPLATES.indexOf(template);
  const prev = TEMPLATES[(i - 1 + TEMPLATES.length) % TEMPLATES.length];
  const next = TEMPLATES[(i + 1) % TEMPLATES.length];

  return (
    <>
      <nav className="sticky top-0 z-40 flex items-center gap-2 bg-stone-900/90 px-3 py-2.5 text-sm text-white backdrop-blur">
        <Link href={base} className="rounded-full px-2 py-1 hover:bg-stone-200" title={t.all} aria-label={t.all}>
          <Icon name="menu" />
        </Link>
        <Link href={`${base}/${prev.id}`} className="rounded-full px-2 py-1 hover:bg-stone-200" aria-label={`${t.prev}: ${prev.name}`}>
          ‹
        </Link>
        <SiteLangSwitch lang={lang} className="max-sm:hidden" />
        <span className="min-w-0 flex-1 truncate text-center">
          <b>{template.name}</b>
          {template.premium && <span className="ml-1 text-amber-300">★ Premium</span>}
        </span>
        <Link href={`${base}/${next.id}`} className="rounded-full px-2 py-1 hover:bg-stone-200" aria-label={`${t.next}: ${next.name}`}>
          ›
        </Link>
        <Link
          href={template.premium ? (lang === "en" ? createHrefIn("en") : CREATE_HREF) : createHrefIn(lang, template.id)}
          className="shrink-0 whitespace-nowrap rounded-full bg-white px-4 py-1.5 font-semibold text-stone-900"
        >
          {t.use}
        </Link>
      </nav>
      <Invitation
        template={template}
        data={{ ...(lang === "en" ? SAMPLE_EN : SAMPLE), photos: samplePhotos(template.layout) }}
        lang={lang}
        guestName={lang === "en" ? undefined : "Bạn"}
        showBranding={false}
        showGiftBox
        songRequestForm={<SongRequestForm />}
      />
    </>
  );
}
