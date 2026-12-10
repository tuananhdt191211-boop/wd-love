import { mainHost, usernameForHost } from "@/lib/custom-domain";

/**
 * Caddy (on_demand_tls → ask) gọi trước khi xin chứng chỉ HTTPS cho một tên miền lạ: 200 = cho phép.
 * Chỉ cho tên miền của web và tên miền riêng Studio đã xác minh, để người khác không trỏ tên miền bất kỳ vào máy chủ.
 */
export async function GET(req: Request) {
  const domain = (new URL(req.url).searchParams.get("domain") ?? "").toLowerCase().replace(/\.$/, "");
  const main = mainHost();
  const ok = domain === main || domain === `www.${main}` || (!!domain && !!(await usernameForHost(domain).catch(() => null)));
  return new Response(ok ? "ok" : "no", { status: ok ? 200 : 404, headers: { "Cache-Control": "no-store" } });
}
