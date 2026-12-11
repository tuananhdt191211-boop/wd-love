import { INGREDIENTS } from "../data/ingredients";
import type { FurnitureDef } from "../data/types";
import { boltSvg, coinSvg, dishSvg, furnitureSvg, giftSvg, ingredientSvg, scrollSvg, starSvg, svgDataUrl } from "../art/svg";

/**
 * Minh họa vector nhiều lớp của game (React). Mỗi hình là một tài liệu SVG riêng nạp qua
 * background-image (data URL, cache theo khóa), nên id gradient không bao giờ đụng nhau
 * và không có ảnh ngoài nào phải tải.
 */

const cache = new Map<string, string>();
const url = (key: string, make: () => string) => {
  let u = cache.get(key);
  if (!u) {
    u = `url("${svgDataUrl(make())}")`;
    cache.set(key, u);
  }
  return u;
};

function Art({ k, make, className, label }: { k: string; make: () => string; className: string; label?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`inline-block shrink-0 bg-contain bg-center bg-no-repeat align-middle ${className}`}
      style={{ backgroundImage: url(k, make) }}
    />
  );
}

type P = { className?: string; label?: string };

/** 12 món ăn vẽ riêng (thẻ thực đơn, bếp, bong bóng gọi món) */
export function DishIllustration({ id, className = "size-12", label }: P & { id: string }) {
  return <Art k={`d:${id}`} make={() => dishSvg(id, 128)} className={className} label={label} />;
}

/** 20 nguyên liệu: khung bạc cho loại thường, khung vàng ánh kim cho loại hiếm */
export function IngredientIllustration({ id, className = "size-8", framed = true, label }: P & { id: string; framed?: boolean }) {
  const rare = INGREDIENTS[id]?.rarity === "rare";
  return <Art k={`i:${id}:${framed}`} make={() => ingredientSvg(id, rare, framed, 96)} className={className} label={label} />;
}

export function FurnitureIllustration({ def, className = "size-14" }: { def: FurnitureDef; className?: string }) {
  return <Art k={`f:${def.id}`} make={() => furnitureSvg(def, 128)} className={className} />;
}

export function CoinIcon({ className = "size-5", label }: P) {
  return <Art k="coin" make={() => coinSvg(64)} className={className} label={label} />;
}

export function StarIcon({ className = "size-5", on = true, label }: P & { on?: boolean }) {
  return <Art k={`star:${on}`} make={() => starSvg(64, on)} className={className} label={label} />;
}

export function EnergyBoltIcon({ className = "size-5", label }: P) {
  return <Art k="bolt" make={() => boltSvg(64)} className={className} label={label} />;
}

export function GiftBoxIcon({ className = "size-6", label }: P) {
  return <Art k="gift" make={() => giftSvg(64)} className={className} label={label} />;
}

export function QuizScrollIcon({ className = "size-6", label }: P) {
  return <Art k="quiz" make={() => scrollSvg(64)} className={className} label={label} />;
}
