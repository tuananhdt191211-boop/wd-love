import "server-only";
import { getSettings } from "./settings";

/*
 * Trợ lý AI dùng chung (tìm Studio cưới bằng câu hỏi, Trợ lý viết blog, AI kiểm tra trước khi admin duyệt).
 * Không gắn với nhà cung cấp nào: admin nhập ở /admin/cai-dat một endpoint "tương thích OpenAI"
 * (POST {AI_BASE_URL}/chat/completions, Authorization: Bearer {AI_API_KEY}, model {AI_MODEL}).
 * Google Gemini, Groq, OpenRouter, Ollama (chạy trên máy) đều nói chuẩn này. Thiếu AI_BASE_URL hoặc
 * AI_MODEL = tắt mọi tính năng AI (nút ẩn, tìm kiếm dùng bộ đọc từ khóa).
 * Chỉ chạy trên server: khóa không bao giờ ra trình duyệt.
 */

export type AiConfig = { baseUrl: string; apiKey: string; model: string };

/** Gợi ý điền sẵn trong trang cài đặt; tên model có thể đổi theo thời gian, admin bấm "Kiểm tra" để xem danh sách thật */
export const AI_PRESETS = [
  {
    id: "gemini",
    label: "Google Gemini (miễn phí)",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-2.5-flash",
    keyUrl: "https://aistudio.google.com/apikey",
    note: "Gói miễn phí giới hạn số lượt mỗi phút/ngày; Google có thể dùng dữ liệu gói miễn phí để cải thiện sản phẩm.",
  },
  {
    id: "groq",
    label: "Groq (miễn phí, rất nhanh)",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "llama-3.3-70b-versatile",
    keyUrl: "https://console.groq.com/keys",
    note: "Gói miễn phí giới hạn lượt theo phút/ngày. Model Llama không xem được ảnh.",
  },
  {
    id: "openrouter",
    label: "OpenRouter (các model :free)",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "meta-llama/llama-3.3-70b-instruct:free",
    keyUrl: "https://openrouter.ai/keys",
    note: "Chọn model có đuôi :free để không mất tiền; số lượt miễn phí mỗi ngày có hạn.",
  },
  {
    id: "ollama",
    label: "Ollama (tự chạy trên máy chủ)",
    baseUrl: "http://localhost:11434/v1",
    model: "qwen2.5:7b",
    keyUrl: "https://ollama.com/download",
    note: "Miễn phí hoàn toàn, dữ liệu không rời máy chủ; cần máy đủ RAM. Không cần khóa (để trống).",
  },
] as const;

/** Địa chỉ hợp lệ: https, hoặc http chỉ cho máy chủ nội bộ (Ollama) */
export function validAiBaseUrl(raw: string) {
  try {
    const u = new URL(raw);
    if (u.protocol === "https:") return true;
    return u.protocol === "http:" && ["localhost", "127.0.0.1", "host.docker.internal", "ollama"].includes(u.hostname);
  } catch {
    return false;
  }
}

/** Cấu hình hiện hành; null = AI đang tắt */
export async function aiConfig(): Promise<AiConfig | null> {
  const s = await getSettings();
  const baseUrl = s.AI_BASE_URL.replace(/\/+$/, "");
  if (!baseUrl || !s.AI_MODEL || !validAiBaseUrl(baseUrl)) return null;
  return { baseUrl, apiKey: s.AI_API_KEY, model: s.AI_MODEL };
}

export const aiEnabled = async () => (await aiConfig()) !== null;

export class AiError extends Error {
  constructor(
    message: string,
    readonly status = 0,
  ) {
    super(message);
  }
}

type Part = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
export type AiMessage = { role: "system" | "user" | "assistant"; content: string | Part[] };

/** Một lượt hỏi đáp. Ném AiError với câu tiếng Việt dễ hiểu khi lỗi (hết lượt miễn phí, sai khóa, quá thời gian…) */
export async function aiChat(
  messages: AiMessage[],
  opts: { maxTokens?: number; temperature?: number; timeoutMs?: number; config?: AiConfig } = {},
): Promise<string> {
  const cfg = opts.config ?? (await aiConfig());
  if (!cfg) throw new AiError("Trợ lý AI chưa được bật");
  let res: Response;
  try {
    res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(cfg.apiKey && { Authorization: `Bearer ${cfg.apiKey}` }) },
      body: JSON.stringify({ model: cfg.model, messages, temperature: opts.temperature ?? 0.4, max_tokens: opts.maxTokens ?? 1500 }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 45_000),
      cache: "no-store",
    });
  } catch (err) {
    const timeout = err instanceof Error && err.name === "TimeoutError";
    throw new AiError(timeout ? "AI trả lời quá lâu, thử lại sau nhé" : "Không kết nối được tới dịch vụ AI");
  }
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    console.error(`AI ${res.status}: ${detail}`);
    const msg =
      res.status === 429
        ? "Dịch vụ AI miễn phí đang hết lượt, thử lại sau ít phút"
        : res.status === 401 || res.status === 403
          ? "Khóa AI không hợp lệ (admin kiểm tra lại ở Cài đặt)"
          : res.status === 404
            ? "Không tìm thấy model AI (admin kiểm tra lại tên model)"
            : "Dịch vụ AI đang lỗi, thử lại sau";
    throw new AiError(msg, res.status);
  }
  const data = (await res.json().catch(() => null)) as { choices?: { message?: { content?: unknown } }[] } | null;
  const content = data?.choices?.[0]?.message?.content;
  const text = typeof content === "string" ? content : Array.isArray(content) ? content.map((p) => (typeof p?.text === "string" ? p.text : "")).join("") : "";
  // Một số model "suy nghĩ" trả kèm <think>…</think>
  const clean = text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  if (!clean) throw new AiError("AI không trả lời, thử lại sau");
  return clean;
}

/** Lấy object JSON đầu tiên trong câu trả lời (model miễn phí hay bọc trong ```json … ``` hoặc thêm lời dẫn) */
export function parseJsonLoose(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1] ?? text;
  const start = fenced.indexOf("{");
  const end = fenced.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(fenced.slice(start, end + 1));
  } catch {
    return null;
  }
}

/** Hỏi và nhận JSON; lỗi định dạng thì hỏi lại một lần */
export async function aiJson(messages: AiMessage[], opts: Parameters<typeof aiChat>[1] = {}): Promise<unknown> {
  const first = await aiChat(messages, { temperature: 0.1, ...opts });
  const parsed = parseJsonLoose(first);
  if (parsed) return parsed;
  const retry = await aiChat([...messages, { role: "assistant", content: first }, { role: "user", content: "Chỉ trả về đúng một object JSON hợp lệ, không thêm chữ nào khác." }], {
    temperature: 0,
    ...opts,
  });
  const again = parseJsonLoose(retry);
  if (!again) throw new AiError("AI trả lời sai định dạng, thử lại sau");
  return again;
}

/** Kiểm tra kết nối cho trang cài đặt: danh sách model (nếu nhà cung cấp hỗ trợ) + một câu hỏi thử */
export async function aiTest(cfg: AiConfig): Promise<{ ok: boolean; message: string; models: string[] }> {
  let models: string[] = [];
  try {
    const res = await fetch(`${cfg.baseUrl}/models`, {
      headers: cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {},
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as { data?: { id?: string }[] };
      models = (data.data ?? []).map((m) => String(m.id ?? "").replace(/^models\//, "")).filter(Boolean).slice(0, 60);
    }
  } catch {
    // Không phải nhà cung cấp nào cũng có /models; vẫn thử câu hỏi bên dưới
  }
  try {
    const reply = await aiChat([{ role: "user", content: "Trả lời đúng một từ: OK" }], { config: cfg, maxTokens: 20, timeoutMs: 30_000 });
    return { ok: true, message: `Kết nối được. Model trả lời: “${reply.slice(0, 60)}”`, models };
  } catch (err) {
    return { ok: false, message: err instanceof AiError ? err.message : "Không gọi được AI", models };
  }
}

/** Kết quả AI kiểm tra nội dung chờ duyệt (lưu ở BlogPost.aiReview / VendorClaim.aiReview) */
export type AiReview = {
  verdict: "ok" | "review" | "reject";
  reasons: string[];
  suggestion: string;
  model: string;
  at: string;
  note?: string;
};

export function asAiReview(v: unknown): AiReview | null {
  if (!v || typeof v !== "object") return null;
  const r = v as Partial<AiReview>;
  if (r.verdict !== "ok" && r.verdict !== "review" && r.verdict !== "reject") return null;
  return {
    verdict: r.verdict,
    reasons: Array.isArray(r.reasons) ? r.reasons.map(String).slice(0, 6) : [],
    suggestion: typeof r.suggestion === "string" ? r.suggestion : "",
    model: String(r.model ?? ""),
    at: String(r.at ?? ""),
    ...(r.note && { note: String(r.note) }),
  };
}

/** Chuẩn hóa câu trả lời kiểm duyệt của model thành AiReview */
export function toAiReview(raw: unknown, model: string, note?: string): AiReview {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const v = String(o.verdict ?? "").toLowerCase();
  const verdict: AiReview["verdict"] = v === "ok" || v === "reject" ? v : "review";
  const reasons = (Array.isArray(o.reasons) ? o.reasons : [])
    .map((x) => String(x).trim())
    .filter(Boolean)
    .slice(0, 6)
    .map((x) => x.slice(0, 240));
  const suggestion = String(o.suggestion ?? "").trim().slice(0, 300);
  return { verdict, reasons, suggestion, model, at: new Date().toISOString(), ...(note && { note }) };
}
