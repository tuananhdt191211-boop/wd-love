import { msgIn } from "@/lib/site-messages";
import { getSiteLang } from "@/lib/site-lang-server";
import { AiError, aiChat, aiConfig, parseJsonLoose } from "@/lib/ai";
import { BLOG_AI_LIMITS, BLOG_AI_TASKS, BLOG_SYSTEM, blogPrompt, siteFacts, type BlogAiTask } from "@/lib/ai-blog";
import { getCurrentUser } from "@/lib/dal";
import { hit } from "@/lib/rate-limit";

// Viết cả bài có thể mất cả phút với model miễn phí
export const maxDuration = 120;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/**
 * Trợ lý viết blog: nhận nội dung đang soạn, trả văn bản gợi ý (hoặc tiêu đề + tóm tắt) để người viết tự chèn.
 * Cần đăng nhập và AI đang bật. Tối đa 30 lượt/ngày (admin 300). Admin có thể kèm số liệu thật của site.
 */
export async function POST(req: Request) {
  const lang = await getSiteLang();
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: msgIn(lang, "Đăng nhập để dùng Trợ lý AI") }, { status: 401 });
  const cfg = await aiConfig();
  if (!cfg) return Response.json({ error: msgIn(lang, "Trợ lý AI chưa được bật") }, { status: 503 });

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const task = BLOG_AI_TASKS.find((t) => t === b?.task) as BlogAiTask | undefined;
  if (!b || !task) return Response.json({ error: msgIn(lang, "Yêu cầu không hợp lệ") }, { status: 400 });
  const input = {
    task,
    title: str(b.title, 200).trim(),
    excerpt: str(b.excerpt, 400).trim(),
    body: str(b.body, BLOG_AI_LIMITS.input).trim(),
    selection: str(b.selection, BLOG_AI_LIMITS.input).trim(),
    notes: str(b.notes, BLOG_AI_LIMITS.notes).trim(),
    facts: null as string | null,
  };
  if ((task === "outline" || task === "meta") && !input.title && !input.notes && !input.body) {
    return Response.json({ error: msgIn(lang, "Nhập tiêu đề hoặc vài ý chính trước đã") }, { status: 400 });
  }
  if ((task === "draft" && !input.title && !input.body && !input.notes) || ((task === "continue" || task === "polish") && !input.body && !input.selection)) {
    return Response.json({ error: msgIn(lang, task === "polish" ? "Chưa có nội dung để sửa" : "Viết vài dòng hoặc lập dàn ý trước đã") }, { status: 400 });
  }

  const isAdmin = user.role === "ADMIN";
  if (!hit(`ai-blog:${user.id}`, isAdmin ? BLOG_AI_LIMITS.perDayAdmin : BLOG_AI_LIMITS.perDayUser, 86_400_000)) {
    return Response.json({ error: msgIn(lang, `Bạn đã dùng hết ${BLOG_AI_LIMITS.perDayUser} lượt Trợ lý AI hôm nay, mai dùng tiếp nhé`) }, { status: 429 });
  }
  if (isAdmin && b.siteData === true) input.facts = await siteFacts();

  const { prompt, maxTokens } = blogPrompt(input);
  try {
    const text = await aiChat(
      [
        { role: "system", content: BLOG_SYSTEM },
        { role: "user", content: prompt },
      ],
      { config: cfg, maxTokens, temperature: task === "polish" ? 0.2 : 0.7, timeoutMs: 100_000 },
    );
    if (task === "meta") {
      const j = parseJsonLoose(text) as { titles?: unknown; excerpt?: unknown } | null;
      const titles = (Array.isArray(j?.titles) ? j.titles : []).map((t) => String(t).trim().slice(0, 140)).filter(Boolean).slice(0, 3);
      const excerpt = typeof j?.excerpt === "string" ? j.excerpt.trim().slice(0, 280) : "";
      if (!titles.length && !excerpt) return Response.json({ error: msgIn(lang, "AI trả lời sai định dạng, thử lại nhé") }, { status: 502 });
      return Response.json({ titles, excerpt });
    }
    // Bỏ khối ``` nếu model lỡ bọc cả bài
    return Response.json({ text: text.replace(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```$/i, "$1").trim() });
  } catch (err) {
    const message = err instanceof AiError ? err.message : "Trợ lý AI đang lỗi, thử lại sau";
    return Response.json({ error: msgIn(lang, message) }, { status: 502 });
  }
}
