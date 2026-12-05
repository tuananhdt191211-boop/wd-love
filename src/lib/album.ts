/** Kiểu album ảnh trên thiệp: "auto" = theo mẫu, "coverflow" = carousel 3D, "flip" = lật ảnh */
export const ALBUM_STYLES = ["auto", "coverflow", "flip"] as const;
export type AlbumStyle = (typeof ALBUM_STYLES)[number];

export const ALBUM_STYLE_LABEL: Record<AlbumStyle, { title: string; hint: string }> = {
  auto: { title: "Theo mẫu thiệp", hint: "Lưới ảnh, dải phim, ảnh polaroid… tùy mẫu" },
  coverflow: { title: "Carousel 3D", hint: "Ảnh giữa nổi lên, hai bên xoay nghiêng" },
  flip: { title: "Lật ảnh", hint: "Ảnh lật như lật tấm thiệp, có xấp ảnh phía sau" },
};

/** Số giây tự chuyển ảnh (0 = không tự chuyển) */
export const ALBUM_SECONDS = [0, 2, 3, 4, 5, 7, 10] as const;
export const ALBUM_SECONDS_DEFAULT = 4;

export const isAlbumStyle = (v: string): v is AlbumStyle => (ALBUM_STYLES as readonly string[]).includes(v);
