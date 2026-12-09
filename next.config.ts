import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Ảnh tĩnh trong public/ (hoa, ảnh mẫu, giấy) mặc định bị Vercel gửi "max-age=0": trình duyệt hỏi lại máy chủ mỗi lần.
  // Cho cache 30 ngày (+ dùng bản cũ trong lúc kiểm tra lại); đổi ảnh thì đặt tên file mới.
  async headers() {
    const cache = [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=604800" }];
    return ["/hoa/:path*", "/mau/:path*", "/giay/:path*"].map((source) => ({ source, headers: cache }));
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
