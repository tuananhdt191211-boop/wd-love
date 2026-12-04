import type { CSSProperties } from "react";

const segmenter = new Intl.Segmenter("vi", { granularity: "grapheme" });

type Props = {
  text: string;
  className?: string;
  /** Giây trước khi chữ đầu tiên hiện */
  delay?: number;
  /** Giây giữa hai chữ liên tiếp */
  step?: number;
  style?: CSSProperties;
};

/**
 * Chữ hiện lần lượt từng ký tự. Tách theo grapheme để dấu tiếng Việt không bị tách khỏi chữ,
 * mỗi từ giữ nguyên trên một dòng. Đặt trong vùng .await-open để chỉ chạy sau khi mở phong bì.
 */
export function AnimatedText({ text, className = "", delay = 0, step = 0.05, style }: Props) {
  let i = 0;
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <span className={className} style={style}>
      <span className="sr-only">{text}</span>
      {words.map((word, w) => (
        <span key={w} aria-hidden>
          <span className="inline-block whitespace-nowrap">
            {[...segmenter.segment(word)].map(({ segment }, k) => (
              <span key={k} className="letter" style={{ animationDelay: `${(delay + i++ * step).toFixed(2)}s` }}>
                {segment}
              </span>
            ))}
          </span>
          {w < words.length - 1 && " "}
        </span>
      ))}
    </span>
  );
}
