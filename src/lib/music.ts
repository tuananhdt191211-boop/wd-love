import "server-only";
import type { Plan } from "@/generated/prisma/enums";
import { db } from "./db";
import { mediaUrl } from "./media";
import { PLANS } from "./plans";
import type { PickerTrack, PlayerTrack } from "./tracks";

/*
 * Trạm phát nhạc. Một thiệp có danh sách phát (WeddingTrack) gồm bài từ kho chung
 * (Track.weddingId = null, admin quản lý) và/hoặc nhạc riêng chủ thiệp tải lên (Track.weddingId = thiệp đó).
 */

const pickerSelect = { id: true, title: true, artist: true, category: true, storageKey: true, weddingId: true } as const;

function toPicker(t: { id: string; title: string; artist: string | null; category: string | null; storageKey: string; weddingId: string | null }): PickerTrack {
  return { id: t.id, title: t.title, artist: t.artist, category: t.category, src: mediaUrl(t.storageKey), own: t.weddingId !== null };
}

/** Kho nhạc chung, xếp theo nhóm rồi tên bài */
export async function getLibraryTracks(): Promise<PickerTrack[]> {
  const rows = await db.track.findMany({
    where: { weddingId: null },
    orderBy: [{ category: "asc" }, { title: "asc" }],
    select: pickerSelect,
  });
  return rows.map(toPicker);
}

/** Nhạc riêng của một thiệp (gọi sau khi đã kiểm tra quyền sở hữu) */
export async function getOwnTracks(weddingId: string): Promise<PickerTrack[]> {
  const rows = await db.track.findMany({ where: { weddingId }, orderBy: { createdAt: "asc" }, select: pickerSelect });
  return rows.map(toPicker);
}

export async function getPlaylistIds(weddingId: string) {
  const rows = await db.weddingTrack.findMany({ where: { weddingId }, orderBy: { sortOrder: "asc" }, select: { trackId: true } });
  return rows.map((r) => r.trackId);
}

/**
 * Lọc danh sách phát gửi từ form: chỉ giữ bài trong kho chung hoặc nhạc riêng của chính thiệp này
 * (weddingId null khi đang tạo thiệp mới), giữ nguyên thứ tự. Quá giới hạn gói thì trả lỗi.
 */
export async function resolvePlaylist(
  weddingId: string | null,
  ids: string[],
  plan: Plan,
): Promise<{ ids: string[] } | { error: string }> {
  if (ids.length === 0) return { ids };
  const max = PLANS[plan].maxTracks;
  if (ids.length > max) {
    return {
      error:
        plan === "FREE"
          ? `Gói Miễn phí được ${max} bài. Nâng cấp Premium để có danh sách phát tới ${PLANS.PREMIUM.maxTracks} bài.`
          : `Danh sách phát tối đa ${max} bài.`,
    };
  }
  const allowed = await db.track.findMany({
    where: { id: { in: ids }, OR: [{ weddingId: null }, ...(weddingId ? [{ weddingId }] : [])] },
    select: { id: true },
  });
  const ok = new Set(allowed.map((t) => t.id));
  return { ids: ids.filter((id) => ok.has(id)) };
}

/** Bài để phát ở trang xem trước: chỉ bài được phép (kho chung / nhạc riêng của thiệp), đúng thứ tự, tối đa `max` */
export async function getPlayerTracks(ids: string[], weddingId: string | null, max: number): Promise<PlayerTrack[]> {
  if (ids.length === 0) return [];
  const rows = await db.track.findMany({
    where: { id: { in: ids }, OR: [{ weddingId: null }, ...(weddingId ? [{ weddingId }] : [])] },
    select: { id: true, title: true, artist: true, storageKey: true },
  });
  const byId = new Map(rows.map((t) => [t.id, t]));
  return ids
    .map((id) => byId.get(id))
    .filter((t) => t !== undefined)
    .slice(0, max)
    .map((t) => ({ id: t.id, title: t.title, artist: t.artist, src: mediaUrl(t.storageKey) }));
}

/** Slug các thiệp đang phát một bài (để làm mới cache thiệp khi bài bị sửa/xóa) */
export async function slugsUsingTrack(trackId: string) {
  const rows = await db.weddingTrack.findMany({ where: { trackId }, select: { wedding: { select: { slug: true } } } });
  return rows.map((r) => r.wedding.slug);
}
