import { coinSvg, svgDataUrl } from "../art/svg";

/**
 * "Nam châm" phần thưởng: đồng xu / quả cầu EXP bật lên từ chỗ rơi rồi bay theo đường cong Bézier
 * vào viên vàng (data-coin-target) hoặc thanh EXP (data-exp-target) trên HUD. Web Animations API,
 * không thư viện; tắt khi người dùng chọn giảm chuyển động.
 */

let live = 0;
const MAX_LIVE = 10;
let coinBg = "";

export function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Bay từ (x, y) trong khung `root` tới phần tử đích; onArrive gọi khi chạm đích */
export function flyReward(root: HTMLElement, kind: "coin" | "exp", from: { x: number; y: number }, onArrive?: () => void, delay = 0) {
  const target = root.querySelector<HTMLElement>(kind === "coin" ? "[data-coin-target]" : "[data-exp-target]");
  if (!target || live >= MAX_LIVE || reducedMotion()) {
    onArrive?.();
    return;
  }
  const rr = root.getBoundingClientRect();
  const tr = target.getBoundingClientRect();
  const to = { x: tr.left - rr.left + (kind === "coin" ? 16 : tr.width * 0.6), y: tr.top - rr.top + tr.height / 2 };
  const el = document.createElement("span");
  el.className = kind === "coin" ? "gm-coin-fly" : "gm-coin-fly gm-exp-fly";
  if (kind === "coin") {
    coinBg ||= `url("${svgDataUrl(coinSvg(64))}")`;
    el.style.backgroundImage = coinBg;
  }
  root.appendChild(el);
  live++;
  // Bật lên một chút rồi bay vòng cung tới đích
  const pop = { x: from.x + (Math.random() - 0.5) * 36, y: from.y - 26 - Math.random() * 18 };
  const ctrl = { x: (pop.x + to.x) / 2 + (to.x > pop.x ? -60 : 60), y: Math.min(pop.y, to.y) - 90 };
  const frames: Keyframe[] = [{ transform: `translate(${from.x}px, ${from.y}px) scale(.4)`, opacity: 0, offset: 0 }];
  frames.push({ transform: `translate(${pop.x}px, ${pop.y}px) scale(1.15)`, opacity: 1, offset: 0.22 });
  const N = 10;
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    const u = 1 - t;
    const x = u * u * pop.x + 2 * u * t * ctrl.x + t * t * to.x;
    const y = u * u * pop.y + 2 * u * t * ctrl.y + t * t * to.y;
    frames.push({ transform: `translate(${x}px, ${y}px) scale(${1.1 - t * 0.45})`, opacity: 1, offset: 0.22 + 0.78 * t });
  }
  const anim = el.animate(frames, { duration: 850, delay, easing: "cubic-bezier(.45,0,.55,1)", fill: "both" });
  const done = () => {
    el.remove();
    live--;
    onArrive?.();
  };
  anim.onfinish = done;
  anim.oncancel = done;
}
