import { revalidateTag } from "next/cache";
import { weddingTag } from "@/lib/public-data";
import { UploadError, saveMusic } from "@/lib/uploads";

export async function POST(req: Request, ctx: RouteContext<"/api/weddings/[id]/music">) {
  const { id } = await ctx.params;
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new UploadError("Thiếu file nhạc");
    const wedding = await saveMusic(id, file);
    revalidateTag(weddingTag(wedding.slug), { expire: 0 });
    return Response.json({ ok: true });
  } catch (err) {
    if (err instanceof UploadError) return Response.json({ error: err.message }, { status: err.status });
    console.error(err);
    return Response.json({ error: "Có lỗi xảy ra, vui lòng thử lại" }, { status: 500 });
  }
}
