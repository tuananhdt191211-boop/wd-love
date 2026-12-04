import { Great_Vibes, Playfair_Display } from "next/font/google";

/** Font riêng của trang chủ: tiêu đề có chân và chữ viết tay (đều có bộ chữ tiếng Việt) */
export const display = Playfair_Display({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

export const script = Great_Vibes({
  subsets: ["latin", "vietnamese"],
  weight: "400",
  display: "swap",
});
