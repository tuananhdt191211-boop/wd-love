import Link from "next/link";

/** Màn mở đầu (dùng khi đang tải và khi chưa đăng nhập). Vẽ bằng SVG, không ảnh. */
export function GameSplash({ loading = true, children }: { loading?: boolean; children?: React.ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-[radial-gradient(circle_at_50%_35%,#fffbf5,#fde9c8_55%,#fbcfe8)] px-6 text-center">
      <svg viewBox="0 0 200 150" className="w-56 max-w-[70vw] drop-shadow-md" aria-hidden>
        <ellipse cx="100" cy="138" rx="86" ry="10" fill="#fcd9b6" />
        <rect x="30" y="52" width="140" height="84" rx="6" fill="#fdf0d5" stroke="#d9b98a" strokeWidth="2" />
        <path d="M22 56l14-28h128l14 28z" fill="#f43f5e" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <path key={i} d={`M${22 + i * 22.3} 56a11 11 0 0 0 22 0`} fill={i % 2 ? "#f43f5e" : "#fff1f2"} />
        ))}
        <rect x="46" y="78" width="44" height="34" rx="4" fill="#bae6fd" stroke="#fff" strokeWidth="3" />
        <rect x="112" y="80" width="36" height="56" rx="4" fill="#b45309" />
        <circle cx="140" cy="108" r="2.5" fill="#fde047" />
        <rect x="72" y="34" width="56" height="16" rx="8" fill="#fff" stroke="#f43f5e" strokeWidth="2" />
        <circle cx="100" cy="42" r="4" fill="#f97316" />
        <g className={loading ? "animate-pulse" : ""}>
          <path d="M60 30c0-6 6-6 6-12M72 28c0-6 6-6 6-12" stroke="#a8a29e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      </svg>
      <div>
        <h1 className="gm-wood inline-block rounded-2xl border-b-[5px] border-[#6b3a12] px-5 py-2 text-3xl font-black tracking-tight text-amber-50 shadow-lg ring-2 ring-[#facc15] [text-shadow:0_2px_0_#5b2d0b] sm:text-4xl">Quán Nhỏ Phố Mình</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm font-semibold text-amber-900/80">Nấu món Việt, bưng bê, dọn bàn, trang trí quán và ghé phụ quán hàng xóm.</p>
      </div>
      {children ?? (loading ? <p className="text-sm font-semibold text-amber-700">Đang dọn quán…</p> : null)}
      <Link href="/" className="text-xs font-semibold text-stone-500 underline-offset-4 hover:underline">
        Về trang chủ
      </Link>
    </div>
  );
}
