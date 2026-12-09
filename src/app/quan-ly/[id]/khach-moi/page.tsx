import Link from "next/link";
import { getMyWedding } from "@/lib/dal";
import { formatWeddingDate } from "@/lib/dates";
import { db } from "@/lib/db";
import { readExtraEvents } from "@/lib/events";
import { nameKey, type GuestStatus } from "@/lib/guests";
import { siteUrl } from "@/lib/site";
import { GuestManager, type GuestRow } from "./GuestManager";

export const metadata = { title: "Danh sách khách mời" };

const ANSWER: Record<string, GuestStatus> = { ATTENDING: "yes", DECLINED: "no", MAYBE: "maybe" };

export default async function GuestListPage({ params }: PageProps<"/quan-ly/[id]/khach-moi">) {
  const { id } = await params;
  const wedding = await getMyWedding(id);
  const [guests, loose] = await Promise.all([
    db.guest.findMany({
      where: { weddingId: wedding.id },
      orderBy: { createdAt: "asc" },
      include: { rsvps: { orderBy: { createdAt: "desc" }, take: 1, select: { attendance: true, guestCount: true } } },
    }),
    // Câu trả lời gửi từ link chung (không có mã khách): so tên để gợi ý
    db.rsvp.findMany({
      where: { weddingId: wedding.id, guestId: null },
      orderBy: { createdAt: "desc" },
      select: { name: true, attendance: true, guestCount: true },
    }),
  ]);
  const byName = new Map<string, (typeof loose)[number]>();
  for (const r of loose) if (!byName.has(nameKey(r.name))) byName.set(nameKey(r.name), r);

  const rows: GuestRow[] = guests.map((g) => {
    const linked = g.rsvps[0];
    const guessed = linked ? null : byName.get(nameKey(g.name));
    const answer = linked ?? guessed;
    const status: GuestStatus = answer ? ANSWER[answer.attendance] : g.openedAt ? "opened" : g.sentAt ? "sent" : "new";
    return {
      id: g.id,
      token: g.token,
      name: g.name,
      side: g.side,
      group: g.group,
      phone: g.phone,
      note: g.note,
      sent: !!g.sentAt,
      openCount: g.openCount,
      lastOpenAt: g.lastOpenAt?.toISOString() ?? null,
      status,
      people: answer && answer.attendance !== "DECLINED" ? answer.guestCount : 0,
      guessed: !!guessed,
    };
  });

  const hasSides = [wedding.eventSide, ...readExtraEvents(wedding.extraEvents).map((e) => e.side)].some((s) => s !== "both");

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/quan-ly/${wedding.id}`} className="text-sm text-stone-500 hover:text-stone-800">
          ← {wedding.groomName} &amp; {wedding.brideName}
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Danh sách khách mời</h1>
        <p className="mt-1 text-sm text-stone-500">
          Mỗi khách một link riêng: bìa thiệp ghi đúng tên, bạn biết ai đã xem thiệp và ai đã trả lời.
        </p>
      </div>
      <GuestManager
        weddingId={wedding.id}
        baseUrl={`${siteUrl()}/thiep/${wedding.slug}`}
        couple={`${wedding.groomName} & ${wedding.brideName}`}
        dateText={formatWeddingDate(wedding.eventDate)}
        hasSides={hasSides}
        guests={rows}
      />
    </div>
  );
}
