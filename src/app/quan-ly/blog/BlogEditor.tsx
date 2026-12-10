"use client";
/* eslint-disable @next/next/no-img-element -- ảnh blog vừa tải lên, phát qua /media */

import { startTransition, useActionState, useRef, useState } from "react";
import { saveBlogPost } from "@/app/actions/blog";
import { BLOG_CATEGORIES, BLOG_LIMITS, blogImageUrl } from "@/lib/blog";
import { BlogBody } from "@/lib/blog-markdown";
import { BlogAiPanel } from "./BlogAiPanel";
import type { FormState } from "@/lib/validation";
import { Icon } from "@/components/MenuIcon";

type Initial = { id?: string; title: string; excerpt: string; body: string; category: string; coverKey: string };

async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/blog/images", { method: "POST", body: form });
  const data = (await res.json().catch(() => ({}))) as { key?: string; error?: string };
  if (!res.ok || !data.key) throw new Error(data.error ?? "Tải ảnh thất bại");
  return data.key;
}

function Errors({ list }: { list?: string[] }) {
  return list?.length ? <p className="mt-1 text-sm text-red-600">{list[0]}</p> : null;
}

function Counter({ n, max }: { n: number; max: number }) {
  return <span className={`text-xs tabular-nums ${n > max ? "text-red-600" : "text-stone-500"}`}>{n.toLocaleString("vi-VN")}/{max.toLocaleString("vi-VN")}</span>;
}

/** Nút định dạng: bọc đoạn đang chọn hoặc thêm tiền tố đầu dòng */
const TOOLS: { label: string; title: string; wrap?: [string, string]; prefix?: string }[] = [
  { label: "H2", title: "Tiêu đề mục", prefix: "## " },
  { label: "H3", title: "Tiêu đề nhỏ", prefix: "### " },
  { label: "B", title: "In đậm", wrap: ["**", "**"] },
  { label: "I", title: "In nghiêng", wrap: ["*", "*"] },
  { label: "•", title: "Danh sách", prefix: "- " },
  { label: "1.", title: "Danh sách số", prefix: "1. " },
  { label: "“", title: "Trích dẫn", prefix: "> " },
];

export function BlogEditor({ initial, isAdmin, ai = false }: { initial: Initial; isAdmin: boolean; /** Admin đã bật Trợ lý AI */ ai?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveBlogPost, {});
  const v = { ...initial, ...state.values };
  const [title, setTitle] = useState(v.title);
  const [excerpt, setExcerpt] = useState(v.excerpt);
  const [body, setBody] = useState(v.body);
  const [cover, setCover] = useState(v.coverKey);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [busy, setBusy] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [aiUsed, setAiUsed] = useState(state.values?.aiAssisted === "1");
  const area = useRef<HTMLTextAreaElement>(null);

  const edit = (fn: (text: string, start: number, end: number) => { text: string; caret: [number, number] }) => {
    const el = area.current;
    if (!el) return;
    const { text, caret } = fn(body, el.selectionStart, el.selectionEnd);
    setBody(text);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(...caret);
    });
  };

  const applyTool = (t: (typeof TOOLS)[number]) =>
    edit((text, s, e) => {
      if (t.wrap) {
        const [a, b] = t.wrap;
        const sel = text.slice(s, e) || "chữ";
        return { text: text.slice(0, s) + a + sel + b + text.slice(e), caret: [s + a.length, s + a.length + sel.length] };
      }
      const lineStart = text.lastIndexOf("\n", s - 1) + 1;
      const p = t.prefix!;
      return { text: text.slice(0, lineStart) + p + text.slice(lineStart), caret: [s + p.length, e + p.length] };
    });

  const insertLink = () => {
    const url = prompt("Dán đường link (https://…)");
    if (!url || !/^https?:\/\//.test(url)) return;
    edit((text, s, e) => {
      const label = text.slice(s, e) || "liên kết";
      const md = `[${label}](${url})`;
      return { text: text.slice(0, s) + md + text.slice(e), caret: [s + md.length, s + md.length] };
    });
  };

  const onImage = async (file: File | undefined, target: "cover" | "body") => {
    if (!file) return;
    setUploadError(null);
    setBusy(target);
    try {
      const key = await uploadImage(file);
      if (target === "cover") setCover(key);
      else
        edit((text, s) => {
          const md = `\n\n![${file.name.replace(/\.[^.]+$/, "").slice(0, 60)}](${key})\n\n`;
          return { text: text.slice(0, s) + md + text.slice(s), caret: [s + md.length, s + md.length] };
        });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Tải ảnh thất bại");
    } finally {
      setBusy(null);
    }
  };

  const e = state.errors ?? {};
  return (
    <form
      // Gọi action trong transition thay vì action={…}: React không reset form, nội dung dài không bị mất khi có lỗi
      onSubmit={(ev) => {
        ev.preventDefault();
        const data = new FormData(ev.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-6"
    >
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="coverKey" value={cover} />
      <input type="hidden" name="aiAssisted" value={aiUsed ? "1" : ""} />

      {state.message && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{state.message}</p>}

      {/* Ảnh bìa */}
      <div>
        <span className="field-label">Ảnh bìa (không bắt buộc)</span>
        <label className="group relative flex aspect-[16/7] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-dashed border-stone-300 bg-white transition hover:border-brand">
          {cover ? (
            <>
              <img src={blogImageUrl(cover)} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <span className="absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white backdrop-blur">Đổi ảnh</span>
            </>
          ) : (
            <span className="text-center text-sm text-stone-500">
              <span className="block text-3xl"><Icon name="image" /></span>
              {busy === "cover" ? "Đang tải ảnh…" : "Bấm để chọn ảnh bìa ngang (tối đa 12MB)"}
            </span>
          )}
          <input type="file" accept="image/*" className="sr-only" onChange={(ev) => onImage(ev.target.files?.[0], "cover")} />
        </label>
        {cover && (
          <button type="button" onClick={() => setCover("")} className="mt-1 text-xs text-stone-500 hover:text-red-600">
            Bỏ ảnh bìa
          </button>
        )}
        <Errors list={e.coverKey} />
      </div>

      <div>
        <div className="flex items-end justify-between">
          <label htmlFor="title" className="field-label">
            Tiêu đề
          </label>
          <Counter n={title.length} max={BLOG_LIMITS.title[1]} />
        </div>
        <input id="title" name="title" value={title} onChange={(ev) => setTitle(ev.target.value)} required className="field-input text-lg font-semibold" placeholder="Ví dụ: 7 điều mình ước biết trước khi chọn ngày cưới" aria-invalid={!!e.title} />
        <Errors list={e.title} />
      </div>

      <div className="grid gap-6 sm:grid-cols-[1fr_16rem]">
        <div>
          <div className="flex items-end justify-between">
            <label htmlFor="excerpt" className="field-label">
              Tóm tắt
            </label>
            <Counter n={excerpt.length} max={BLOG_LIMITS.excerpt[1]} />
          </div>
          <textarea id="excerpt" name="excerpt" value={excerpt} onChange={(ev) => setExcerpt(ev.target.value)} rows={3} required className="field-input resize-y" placeholder="Hai, ba câu giới thiệu hiện ở thẻ bài và khi chia sẻ link" aria-invalid={!!e.excerpt} />
          <Errors list={e.excerpt} />
        </div>
        <div>
          <label htmlFor="category" className="field-label">
            Chủ đề
          </label>
          <select id="category" name="category" defaultValue={v.category || ""} required className="field-input" aria-invalid={!!e.category}>
            <option value="" disabled>
              Chọn chủ đề…
            </option>
            {BLOG_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <Errors list={e.category} />
        </div>
      </div>

      {ai && (
        <BlogAiPanel
          title={title}
          excerpt={excerpt}
          body={body}
          area={area}
          isAdmin={isAdmin}
          setTitle={setTitle}
          setExcerpt={setExcerpt}
          setBody={setBody}
          insertAtCursor={(md) => edit((text, s, e) => ({ text: text.slice(0, s) + md + text.slice(e), caret: [s + md.length, s + md.length] }))}
          onApplied={() => {
            setAiUsed(true);
            setTab("write");
          }}
        />
      )}

      {/* Nội dung: viết / xem trước */}
      <div>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <span className="field-label">Nội dung</span>
          <div className="ui-seg text-xs">
            <button type="button" aria-pressed={tab === "write"} onClick={() => setTab("write")}>
              Viết
            </button>
            <button type="button" aria-pressed={tab === "preview"} onClick={() => setTab("preview")}>
              Xem trước
            </button>
          </div>
        </div>

        <div className={tab === "write" ? "" : "hidden"}>
          <div className="mt-2 flex flex-wrap items-center gap-1 rounded-t-xl border border-b-0 border-stone-300 bg-stone-100 p-1.5">
            {TOOLS.map((t) => (
              <button key={t.label} type="button" title={t.title} onClick={() => applyTool(t)} className="min-w-9 rounded-lg px-2 py-1 text-sm font-semibold text-stone-600 transition hover:bg-stone-100 hover:text-stone-900">
                {t.label}
              </button>
            ))}
            <button type="button" title="Chèn liên kết" onClick={insertLink} className="rounded-lg px-2 py-1 text-sm text-stone-600 transition hover:bg-stone-100 hover:text-stone-900">
              <Icon name="link" />
            </button>
            <label title="Chèn ảnh" className="cursor-pointer rounded-lg px-2 py-1 text-sm text-stone-600 transition hover:bg-stone-100 hover:text-stone-900">
              {busy === "body" ? "…" : "Ảnh"}
              <input type="file" accept="image/*" className="sr-only" onChange={(ev) => onImage(ev.target.files?.[0], "body")} />
            </label>
            <span className="ml-auto pr-1">
              <Counter n={body.length} max={BLOG_LIMITS.body[1]} />
            </span>
          </div>
          <textarea
            ref={area}
            name="body"
            value={body}
            onChange={(ev) => setBody(ev.target.value)}
            rows={18}
            className="field-input bl-editor !rounded-t-none resize-y"
            placeholder={"Viết nội dung ở đây.\n\n## Tiêu đề mục\nĐoạn văn… dòng trống để sang đoạn mới.\n\n- Ý thứ nhất\n- Ý thứ hai"}
            aria-invalid={!!e.body}
          />
        </div>
        {tab === "preview" && (
          <div className="mt-2 min-h-64 rounded-2xl border border-stone-300 p-5 sm:p-8" style={{ background: "#fffdfb" }}>
            {body.trim() ? <BlogBody body={body} /> : <p className="text-sm text-stone-500">Chưa có nội dung để xem trước.</p>}
          </div>
        )}
        <Errors list={e.body} />
        {uploadError && <p className="mt-1 text-sm text-red-600">{uploadError}</p>}
        <p className="mt-2 text-xs text-stone-500">
          Định dạng: <code>## Tiêu đề</code>, <code>**đậm**</code>, <code>*nghiêng*</code>, <code>- danh sách</code>, <code>&gt; trích dẫn</code>. Dòng trống để sang đoạn mới.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-5">
        <p className="text-sm text-stone-500">{isAdmin ? "Bạn là admin: bài đăng ngay." : "Bài sẽ hiện trên Blog sau khi được duyệt (thường trong 24 giờ)."}</p>
        <button type="submit" disabled={pending || busy !== null} className="btn-primary">
          {pending ? "Đang gửi…" : isAdmin ? "Đăng bài" : initial.id ? "Gửi lại để duyệt" : "Gửi bài"}
        </button>
      </div>
    </form>
  );
}
