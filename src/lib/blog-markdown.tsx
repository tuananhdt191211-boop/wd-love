/* eslint-disable @next/next/no-img-element -- ảnh blog đã nén sẵn khi tải lên, phát qua /media */
import type { ReactNode } from "react";
import { BLOG_KEY_RE, blogImageUrl } from "./blog";

/**
 * Markdown tối giản cho bài blog, dựng thẳng thành phần tử React (không bao giờ chèn HTML người dùng):
 *   ## Tiêu đề, ### Tiêu đề nhỏ, > trích dẫn, - danh sách, 1. danh sách số,
 *   **đậm**, *nghiêng*, [chữ](https://…), ![chú thích](blog/…-lg.webp) (chỉ ảnh blog của site).
 * Dòng trống ngăn đoạn; xuống dòng đơn giữ nguyên trong đoạn.
 * Dùng được ở server (trang bài viết) và client (xem trước trong trình soạn).
 */

const INLINE = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/g;

function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  text.split("\n").forEach((line, li) => {
    if (li > 0) out.push(<br key={`${keyBase}-br${li}`} />);
    line.split(INLINE).forEach((part, i) => {
      if (!part) return;
      const k = `${keyBase}-${li}-${i}`;
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) out.push(<strong key={k}>{part.slice(2, -2)}</strong>);
      else if (part.startsWith("*") && part.endsWith("*") && part.length > 2) out.push(<em key={k}>{part.slice(1, -1)}</em>);
      else {
        const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
        if (link)
          out.push(
            <a key={k} href={link[2]} target="_blank" rel="nofollow ugc noopener noreferrer">
              {link[1]}
            </a>,
          );
        else out.push(part);
      }
    });
  });
  return out;
}

type Block =
  | { t: "h2" | "h3" | "p" | "quote"; text: string }
  | { t: "ul" | "ol"; items: string[] }
  | { t: "img"; key: string; alt: string };

export function parseBlog(src: string): Block[] {
  const blocks: Block[] = [];
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ t: "p", text: para.join("\n").trim() });
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      flush();
      continue;
    }
    const img = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (img) {
      flush();
      if (BLOG_KEY_RE.test(img[2])) blocks.push({ t: "img", key: img[2], alt: img[1].slice(0, 200) });
      continue;
    }
    const h = trimmed.match(/^(#{2,3})\s+(.+)$/);
    if (h) {
      flush();
      blocks.push({ t: h[1].length === 2 ? "h2" : "h3", text: h[2] });
      continue;
    }
    if (trimmed.startsWith(">")) {
      flush();
      const q = [trimmed.replace(/^>\s?/, "")];
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith(">")) q.push(lines[++i].trim().replace(/^>\s?/, ""));
      blocks.push({ t: "quote", text: q.join("\n") });
      continue;
    }
    const ul = /^[-*]\s+/;
    const ol = /^\d+[.)]\s+/;
    if (ul.test(trimmed) || ol.test(trimmed)) {
      flush();
      const re = ul.test(trimmed) ? ul : ol;
      const items = [trimmed.replace(re, "")];
      while (i + 1 < lines.length && re.test(lines[i + 1].trim())) items.push(lines[++i].trim().replace(re, ""));
      blocks.push({ t: re === ul ? "ul" : "ol", items });
      continue;
    }
    para.push(line);
  }
  flush();
  return blocks;
}

/** Nội dung bài viết; kiểu chữ ở .bl-prose (blog.css) */
export function BlogBody({ body }: { body: string }) {
  return (
    <div className="bl-prose">
      {parseBlog(body).map((b, i) => {
        const k = `b${i}`;
        switch (b.t) {
          case "h2":
            return <h2 key={k}>{inline(b.text, k)}</h2>;
          case "h3":
            return <h3 key={k}>{inline(b.text, k)}</h3>;
          case "quote":
            return <blockquote key={k}>{inline(b.text, k)}</blockquote>;
          case "ul":
            return (
              <ul key={k}>
                {b.items.map((it, j) => (
                  <li key={j}>{inline(it, `${k}-${j}`)}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={k}>
                {b.items.map((it, j) => (
                  <li key={j}>{inline(it, `${k}-${j}`)}</li>
                ))}
              </ol>
            );
          case "img":
            return (
              <figure key={k}>
                <img src={blogImageUrl(b.key)} alt={b.alt} loading="lazy" decoding="async" />
                {b.alt && <figcaption>{b.alt}</figcaption>}
              </figure>
            );
          default:
            return <p key={k}>{inline(b.text, k)}</p>;
        }
      })}
    </div>
  );
}
