import type { Metadata } from "next";
import { CREATE_HREF } from "@/lib/auth-redirect";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { InvitationPhoto } from "@/lib/media";
import { TEMPLATES, getTemplate, isTemplateId, type Template } from "@/templates";
import { Invitation, type InvitationData } from "@/templates/Invitation";
import { SongRequestForm } from "@/app/thiep/[slug]/SongRequestForm";
import { Icon } from "@/components/MenuIcon";

// Trang xem trước mẫu là tĩnh hoàn toàn: build sẵn cho mọi mẫu
export function generateStaticParams() {
  return TEMPLATES.map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: PageProps<"/mau-thiep/[id]">): Promise<Metadata> {
  const { id } = await params;
  const t = getTemplate(id);
  return { title: `Mẫu thiệp ${t.name}`, description: t.description };
}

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

/**
 * `params` chỉ được đọc trong <Suspense> (component con) để mọi link tới /mau-thiep/[id]
 * dùng chung một App Shell khi prefetch; khung chờ giữ đúng thanh điều hướng để không nhảy bố cục.
 */
export default function TemplatePreviewPage({ params }: PageProps<"/mau-thiep/[id]">) {
  return (
    <Suspense fallback={<PreviewFallback />}>
      <TemplatePreview params={params} />
    </Suspense>
  );
}

function PreviewFallback() {
  return (
    <>
      <div className="sticky top-0 z-40 flex h-[52px] items-center justify-center bg-stone-900/90 text-sm text-white/60">
        Đang mở mẫu…
      </div>
      <div className="min-h-dvh bg-stone-100" />
    </>
  );
}

async function TemplatePreview({ params }: { params: PageProps<"/mau-thiep/[id]">["params"] }) {
  const { id } = await params;
  if (!isTemplateId(id)) notFound();
  const template = getTemplate(id);
  const i = TEMPLATES.indexOf(template);
  const prev = TEMPLATES[(i - 1 + TEMPLATES.length) % TEMPLATES.length];
  const next = TEMPLATES[(i + 1) % TEMPLATES.length];

  return (
    <>
      <nav className="sticky top-0 z-40 flex items-center gap-2 bg-stone-900/90 px-3 py-2.5 text-sm text-white backdrop-blur">
        <Link href="/mau-thiep" className="rounded-full px-2 py-1 hover:bg-stone-200" title="Tất cả mẫu">
          <Icon name="menu" />
        </Link>
        <Link href={`/mau-thiep/${prev.id}`} className="rounded-full px-2 py-1 hover:bg-stone-200" aria-label={`Mẫu trước: ${prev.name}`}>
          ‹
        </Link>
        <span className="min-w-0 flex-1 truncate text-center">
          <b>{template.name}</b>
          {template.premium && <span className="ml-1 text-amber-300">★ Premium</span>}
        </span>
        <Link href={`/mau-thiep/${next.id}`} className="rounded-full px-2 py-1 hover:bg-stone-200" aria-label={`Mẫu sau: ${next.name}`}>
          ›
        </Link>
        <Link
          href={template.premium ? CREATE_HREF : `/quan-ly/tao-moi?mau=${template.id}`}
          className="shrink-0 rounded-full bg-white px-4 py-1.5 font-semibold text-stone-900"
        >
          Dùng mẫu này
        </Link>
      </nav>
      <Invitation
        template={template}
        data={{ ...SAMPLE, photos: samplePhotos(template.layout) }}
        guestName="Bạn"
        showBranding={false}
        showGiftBox
        songRequestForm={<SongRequestForm />}
      />
    </>
  );
}
