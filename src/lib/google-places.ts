import "server-only";
import { cacheLife } from "next/cache";
import { getSettings } from "./settings";

/**
 * Google Places API (New), gọi từ server bằng khóa admin nhập ở /admin/cai-dat (GOOGLE_MAPS_API_KEY).
 * Chưa có khóa: mọi hàm trả về null / [] và giao diện ẩn phần Google.
 *
 * Chi phí: Places tính tiền theo lượt và theo nhóm trường (rating/userRatingCount thuộc nhóm "Enterprise"),
 * có hạn mức miễn phí mỗi tháng. Kết quả được cache tạm vài ngày ("use cache", khóa API nằm trong khóa cache)
 * để mỗi địa điểm / mỗi vùng tìm kiếm chỉ tốn vài lượt mỗi tháng. Lỗi thì ném ra (không bị cache) và nơi gọi bắt.
 * Mọi chỗ hiện dữ liệu Google phải ghi nguồn "Google Maps" và có link mở địa điểm trên Google Maps.
 */

const BASE = "https://places.googleapis.com/v1";
/** Cache tạm: dùng lại trong 3 ngày, sau 7 ngày bỏ hẳn */
const LIFE = { stale: 3600, revalidate: 3 * 86_400, expire: 7 * 86_400 };

export type GoogleRating = { rating: number | null; count: number; mapsUri: string | null };
export type GooglePlace = {
  id: string;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  rating: number | null;
  count: number;
  mapsUri: string | null;
};

type RawPlace = {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
};

export async function mapsKey() {
  return (await getSettings()).GOOGLE_MAPS_API_KEY || null;
}

const PLACE_ID_RE = /^[A-Za-z0-9_-]{10,300}$/;
export const isPlaceId = (v: string) => PLACE_ID_RE.test(v);

async function call(key: string, path: string, fieldMask: string, body?: object) {
  const res = await fetch(`${BASE}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": fieldMask },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google Places ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

function toPlace(p: RawPlace): GooglePlace | null {
  if (!p.id || !p.displayName?.text) return null;
  return {
    id: p.id,
    name: p.displayName.text,
    address: p.formattedAddress ?? "",
    lat: p.location?.latitude ?? null,
    lng: p.location?.longitude ?? null,
    rating: typeof p.rating === "number" ? p.rating : null,
    count: p.userRatingCount ?? 0,
    mapsUri: p.googleMapsUri ?? null,
  };
}

async function cachedRating(key: string, placeId: string): Promise<GoogleRating> {
  "use cache";
  cacheLife(LIFE);
  const p = (await call(key, `/places/${encodeURIComponent(placeId)}?languageCode=vi`, "rating,userRatingCount,googleMapsUri")) as RawPlace;
  return { rating: typeof p.rating === "number" ? p.rating : null, count: p.userRatingCount ?? 0, mapsUri: p.googleMapsUri ?? null };
}

/** Sao và số đánh giá Google của một địa điểm đã gắn với nhà cung cấp; null nếu chưa có khóa hoặc lỗi */
export async function placeRating(placeId: string | null | undefined): Promise<GoogleRating | null> {
  if (!placeId || !isPlaceId(placeId)) return null;
  const key = await mapsKey();
  if (!key) return null;
  try {
    return await cachedRating(key, placeId);
  } catch (err) {
    console.error("placeRating:", err);
    return null;
  }
}

async function cachedSearch(key: string, query: string, lat: number, lng: number, radiusM: number): Promise<GooglePlace[]> {
  "use cache";
  cacheLife(LIFE);
  const data = (await call(
    key,
    "/places:searchText",
    "places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.googleMapsUri",
    {
      textQuery: query,
      languageCode: "vi",
      regionCode: "VN",
      pageSize: 12,
      locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius: radiusM } },
    },
  )) as { places?: RawPlace[] };
  return (data.places ?? []).flatMap((p) => toPlace(p) ?? []);
}

/**
 * Gợi ý từ Google Maps quanh một điểm (định vị của khách hoặc trung tâm tỉnh).
 * Tọa độ được làm tròn ~5km để các khách ở gần nhau dùng chung một kết quả cache.
 */
export async function searchPlaces(query: string, at: { lat: number; lng: number }, radiusKm: number): Promise<GooglePlace[]> {
  const key = await mapsKey();
  if (!key) return [];
  const round = (n: number) => Math.round(n * 20) / 20;
  try {
    return await cachedSearch(key, query, round(at.lat), round(at.lng), Math.min(50_000, Math.round(radiusKm * 1000)));
  } catch (err) {
    console.error("searchPlaces:", err);
    return [];
  }
}

/** Tìm địa điểm để nhà cung cấp gắn trang của mình (form đăng ký); không cache, server action tự giới hạn tần suất */
export async function findPlacesForForm(query: string, near?: { lat: number; lng: number }): Promise<GooglePlace[]> {
  const key = await mapsKey();
  if (!key) return [];
  const data = (await call(key, "/places:searchText", "places.id,places.displayName,places.formattedAddress,places.location", {
    textQuery: query,
    languageCode: "vi",
    regionCode: "VN",
    pageSize: 6,
    ...(near && { locationBias: { circle: { center: { latitude: near.lat, longitude: near.lng }, radius: 50_000 } } }),
  })) as { places?: RawPlace[] };
  return (data.places ?? []).flatMap((p) => toPlace(p) ?? []);
}
