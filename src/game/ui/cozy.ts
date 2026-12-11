/**
 * "Warm Cozy Game UI": lớp Tailwind dùng chung cho HUD và các bảng của game.
 * Nút bấm kiểu 3D (viền đáy dày, nhấn thì lún xuống), mã màu theo việc:
 * xanh ngọc = Nấu / Nhận / Lưu, hổ phách = Mua / Nâng cấp, hồng san hô = xã hội và quà.
 */

const base =
  "inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border-b-4 px-3 py-1.5 text-xs font-black transition-all active:translate-y-[3px] active:border-b-0 disabled:cursor-not-allowed disabled:opacity-45 disabled:active:translate-y-0 disabled:active:border-b-4";

export const btnGo = `${base} border-teal-700 bg-gradient-to-b from-emerald-400 to-teal-500 text-white shadow-[0_2px_6px_rgba(13,148,136,.35)] [text-shadow:0_1px_0_rgba(0,0,0,.18)]`;
export const btnBuy = `${base} border-amber-700 bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 shadow-[0_2px_6px_rgba(217,119,6,.35)]`;
export const btnCoral = `${base} border-rose-700 bg-gradient-to-b from-rose-400 to-pink-500 text-white shadow-[0_2px_6px_rgba(225,29,72,.35)] [text-shadow:0_1px_0_rgba(0,0,0,.18)]`;
export const btnPlain = `${base} border-[#d9c3a8] bg-[#fffbf5] text-stone-700 ring-1 ring-[#e7d5c0]`;
export const btnBig = "px-5 py-2.5 text-sm";

/** Chip chọn (tab, vai trò, tỉ lệ đổi) */
export const chip = (on: boolean) =>
  `inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full border-b-2 px-3 py-1.5 text-xs font-black transition-all active:translate-y-[2px] active:border-b-0 ${
    on ? "border-amber-900 bg-gradient-to-b from-amber-700 to-amber-800 text-amber-50" : "border-[#e7d5c0] bg-white text-stone-600 ring-1 ring-[#e7d5c0]"
  }`;

/** Khung kem ấm dùng cho thẻ trong bảng */
export const card = "rounded-2xl border border-[#e7d5c0] bg-[#fffbf5] shadow-[0_2px_0_#e7d5c0]";
export const cardHot = "rounded-2xl border border-[#fbcfe8] bg-rose-50/80 shadow-[0_2px_0_#fbcfe8]";

/** Viên thuốc tối trong suốt trên HUD */
export const darkPill = "flex items-center gap-1.5 rounded-full bg-stone-900/75 px-3 py-1.5 text-sm font-black text-white shadow-lg ring-1 ring-white/10 backdrop-blur-md";

/** Tiêu đề nhóm nhỏ trong bảng */
export const sectionTitle = "mb-2 mt-4 flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-amber-900/70 first:mt-0 after:h-px after:flex-1 after:bg-[#e7d5c0]";

/** Nền phấn màu cho nửa trên thẻ sưu tầm, từ màu chính của món / đồ */
export const pastel = (c: string) => ({ background: `radial-gradient(circle at 50% 38%, #ffffff 0%, ${c}33 55%, ${c}55 100%)` });
