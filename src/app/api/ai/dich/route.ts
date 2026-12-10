import { both, msgIn } from "@/lib/site-messages";
import { getSiteLang } from "@/lib/site-lang-server";
import { AiError, aiEnabled } from "@/lib/ai";
import { getCurrentUser } from "@/lib/dal";
import { clientIp, hit } from "@/lib/rate-limit";
import { TRANSLATE_LIMITS, WEDDING_EN_PAIRS, isTranslateKind, isTranslateTarget } from "@/lib/translate";
import { cachedTranslation, sourceFields, translateAndStore, translateFields, type Fields } from "@/lib/translate-server";

// Bài blog dài có thể mất cả phút với model miễn phí
export const maxDuration = 120;

/** Câu lỗi theo nút VI / EN của người đang dùng */
const fail = async (error: string, status: number) => Response.json({ error: msgIn(await getSiteLang(), error) }, { status });
const aiFail = (err: unknown) => fail(err instanceof AiError ? err.message : "Trợ lý AI đang lỗi, thử lại sau", 502);

/** Nút Dịch hỏi trước xem Trợ lý AI có bật không (không bật thì nút ẩn) */
export async function GET() {
  return Response.json({ enabled: await aiEnabled() }, { headers: { "Cache-Control": "private, max-age=300" } });
}

/**
 * POST {kind: "blog"|"feed"|"studio", id, target: "en"|"vi"} → {fields}: dịch nội dung công khai (đọc từ database).
 * POST {kind: "wedding", fields: {message, coupleStory, dressCode, eventTitle}} → {fields: {messageEn, …}}: chủ thiệp dịch ô tiếng Anh.
 */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return fail("Yêu cầu không hợp lệ", 400);
  if (!(await aiEnabled())) return fail("Trợ lý AI chưa được bật", 503);

  if (b.kind === "wedding") {
    const user = await getCurrentUser();
    if (!user) return fail("Đăng nhập để dùng Trợ lý AI", 401);
    const src = (b.fields ?? {}) as Record<string, unknown>;
    const fields: Fields = {};
    for (const [vi] of WEDDING_EN_PAIRS) {
      const v = typeof src[vi] === "string" ? (src[vi] as string).trim().slice(0, 1000) : "";
      if (v) fields[vi] = v;
    }
    if (!Object.keys(fields).length) return fail("Chưa có chữ tiếng Việt để dịch", 400);
    if (!hit(`ai-dich-thiep:${user.id}`, TRANSLATE_LIMITS.formPerDay, 86_400_000)) {
      return fail(both(`Bạn đã dịch ${TRANSLATE_LIMITS.formPerDay} lần hôm nay, mai dịch tiếp nhé`, `You have translated ${TRANSLATE_LIMITS.formPerDay} times today, try again tomorrow`), 429);
    }
    try {
      const out = await translateFields(fields, "en");
      return Response.json({ fields: Object.fromEntries(WEDDING_EN_PAIRS.filter(([vi]) => out[vi]).map(([vi, en]) => [en, out[vi]])) });
    } catch (err) {
      return aiFail(err);
    }
  }

  const { kind, id, target } = b;
  if (!isTranslateKind(kind) || typeof id !== "string" || id.length > 40 || !isTranslateTarget(target)) return fail("Yêu cầu không hợp lệ", 400);
  const fields = await sourceFields(kind, id);
  if (!fields || !Object.keys(fields).length) return fail("Không tìm thấy nội dung", 404);

  const cached = await cachedTranslation(kind, id, target, fields);
  if (cached) return Response.json({ fields: cached });

  if (!hit(`ai-dich:${await clientIp()}`, TRANSLATE_LIMITS.perIp, 600_000)) {
    return fail(target === "en" ? "Too many translations, please try again in a few minutes" : "Bạn dịch nhiều quá, thử lại sau vài phút nhé", 429);
  }
  try {
    return Response.json({ fields: await translateAndStore(kind, id, target, fields) });
  } catch (err) {
    return aiFail(err);
  }
}
