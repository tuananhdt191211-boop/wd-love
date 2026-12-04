import {
  Be_Vietnam_Pro,
  Cormorant_Garamond,
  Dancing_Script,
  Great_Vibes,
  Lobster,
  Lora,
  Montserrat,
  Pacifico,
  Oswald,
  Patrick_Hand,
  Pinyon_Script,
  Playfair_Display,
} from "next/font/google";

// Mọi font đều có bộ ký tự tiếng Việt. Trình duyệt chỉ tải font mà trang thực sự dùng.
// Lưu ý: next/font yêu cầu tham số viết trực tiếp (literal), không dùng biến.

export const playfair = Playfair_Display({ subsets: ["latin", "vietnamese"], display: "swap" });
export const dancing = Dancing_Script({ subsets: ["latin", "vietnamese"], display: "swap" });
export const beVietnam = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["300", "400", "600"], display: "swap" });
export const greatVibes = Great_Vibes({ subsets: ["latin", "vietnamese"], weight: "400", display: "swap" });
export const pinyon = Pinyon_Script({ subsets: ["latin", "vietnamese"], weight: "400", display: "swap" });
export const cormorant = Cormorant_Garamond({ subsets: ["latin", "vietnamese"], weight: ["400", "600"], style: ["normal", "italic"], display: "swap" });
export const oswald = Oswald({ subsets: ["latin", "vietnamese"], display: "swap" });
export const patrickHand = Patrick_Hand({ subsets: ["latin", "vietnamese"], weight: "400", display: "swap" });
export const lobster = Lobster({ subsets: ["latin", "vietnamese"], weight: "400", display: "swap" });
export const montserrat = Montserrat({ subsets: ["latin", "vietnamese"], weight: ["300", "500", "800"], display: "swap" });
export const pacifico = Pacifico({ subsets: ["latin", "vietnamese"], weight: "400", display: "swap" });
export const lora = Lora({ subsets: ["latin", "vietnamese"], style: ["normal", "italic"], display: "swap" });
