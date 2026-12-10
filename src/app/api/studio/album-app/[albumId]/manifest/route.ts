import { albumAppIconUrl, albumAppInfo } from "@/lib/album-app";

/** Web app manifest riêng của một album (khách cài album lên màn hình chính, biểu tượng là logo studio) */
export async function GET(_req: Request, ctx: RouteContext<"/api/studio/album-app/[albumId]/manifest">) {
  const { albumId } = await ctx.params;
  const a = await albumAppInfo(albumId);
  if (!a) return new Response("Not Found", { status: 404 });
  const manifest = {
    id: a.path,
    name: a.name,
    short_name: a.shortName,
    description: `Album ảnh từ ${a.studio}`,
    lang: "vi",
    start_url: a.path,
    scope: a.path,
    display: "standalone",
    orientation: "portrait",
    background_color: "#fff7f5",
    theme_color: "#ffffff",
    icons: [
      { src: albumAppIconUrl(a.id, 192), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: albumAppIconUrl(a.id, 512), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: albumAppIconUrl(a.id, 512, true), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return Response.json(manifest, {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
