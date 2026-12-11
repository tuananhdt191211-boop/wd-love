import type { CookSlotView, QuestsDTO, RestaurantView, StaffView } from "../data/types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** Gọi /api/nha-hang/{path}: GET khi không có body, POST JSON khi có */
export async function api<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/nha-hang/${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Mất kết nối mạng", 0);
  }
  const data = (await res.json().catch(() => null)) as { error?: string } | null;
  if (!res.ok) throw new ApiError(data?.error ?? "Có lỗi, thử lại sau", res.status);
  return data as T;
}

export interface LiveRes {
  now: number;
  restaurant: RestaurantView;
  cookSlots: CookSlotView[];
  staff: StaffView[];
  quests: QuestsDTO;
}

export const fmt = (n: number) => Math.round(n).toLocaleString("vi-VN");

export function duration(sec: number) {
  if (sec < 60) return `${Math.ceil(sec)} giây`;
  if (sec < 3600) return `${Math.ceil(sec / 60)} phút`;
  const h = Math.floor(sec / 3600);
  const m = Math.ceil((sec % 3600) / 60);
  return m ? `${h} giờ ${m} phút` : `${h} giờ`;
}

export const errText = (e: unknown) => (e instanceof Error ? e.message : "Có lỗi, thử lại sau");
