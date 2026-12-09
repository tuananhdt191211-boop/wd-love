"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { flowerUrl, type Flower } from "./flowers";
import { Cover, Guest, Hint, LIGHT, Sparkle, useOpening, type OpeningProps } from "./Opening";

/**
 * Màn mở đầu dựng 3D thật bằng WebGL (src/templates/three/*): vật thể có hình khối, chất liệu ảnh chụp thật
 * và ánh sáng, tên được in/ép nhũ thẳng lên giấy. Chữ hướng dẫn và tên khách là HTML phủ bên trên.
 * Three.js chỉ tải khi thiệp dùng màn này. Máy không có WebGL thì dùng `fallback` (bản cũ).
 */

import type { Kind3D } from "./three/kinds";
export type { Kind3D };

/** [leaveAt, doneAt] của useOpening, khớp với dòng thời gian trong từng cảnh */
const TIMING: Record<Kind3D, [number, number]> = {
  envelope: [2700, 3400],
  heart: [1700, 2400],
  gift: [2300, 3000],
  curtain: [1700, 2400],
  ringbox: [2400, 3100],
  vinyl: [2700, 3400],
  snowglobe: [2500, 3200],
  lanterns: [2700, 3400],
  silk: [2400, 3100],
  champagne: [2500, 3200],
  balloons: [2500, 3200],
  lacquer: [2700, 3400],
  photos: [2700, 3400],
  foldcard: [2700, 3400],
  doors: [2300, 3000],
  iris: [2000, 2700],
  emboss: [2900, 3600],
};

/** Cảnh có chữ tên ở trên, lời mời ở dưới, nền trong suốt (mở ra là thấy chính tấm thiệp) */
const FRAMED: Partial<Record<Kind3D, string>> = { doors: "Chạm để mở cổng", iris: "Chạm để mở ống kính" };

/**
 * Cảnh đặt trên khăn bàn màu kem: chữ ở vùng nền sáng dùng mực sẫm + quầng trắng thay cho chữ sáng + bóng tối.
 * top/bottom: dòng chữ trên cùng / lời mời phía dưới nằm trên nền sáng.
 */
const ON_LIGHT: Partial<Record<Kind3D, { top: boolean; bottom: boolean }>> = {
  lacquer: { top: true, bottom: true },
  champagne: { top: false, bottom: true },
};

/** Dòng chữ trên cùng và lời mời chạm của từng cảnh */
const COPY: Record<Exclude<Kind3D, "curtain" | "doors" | "iris" | "emboss">, [string, string]> = {
  envelope: ["Thiệp mời cưới", "Chạm để mở phong bì"],
  heart: ["Thiệp mời cưới", "Chạm vào trái tim"],
  gift: ["Một món quà dành cho bạn", "Chạm để mở hộp quà"],
  ringbox: ["Lời hẹn ước trọn đời", "Chạm để mở hộp nhẫn"],
  vinyl: ["Bản tình ca của chúng mình", "Chạm để đặt kim đĩa"],
  snowglobe: ["Thiệp mời cưới", "Chạm để lắc quả cầu tuyết"],
  lanterns: ["Thiệp mời cưới", "Chạm để thả đèn trời"],
  silk: ["Thiệp mời cưới", "Chạm để vén khăn lụa"],
  champagne: ["Cùng nâng ly chúc mừng", "Chạm để cụng ly"],
  balloons: ["Thiệp mời cưới", "Chạm để thả bóng bay"],
  lacquer: ["Lễ thành hôn", "Chạm để mở nắp tráp"],
  photos: ["Những khoảnh khắc của chúng mình", "Chạm để xem thiệp"],
  foldcard: ["Thiệp mời cưới", "Chạm để mở thiệp"],
};

const DEFAULT_FLOWERS: Flower[] = ["rose-pink", "peony-blush", "anemone-white", "rose-cream"];

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Opening3D({ fallback, ...props }: OpeningProps & { kind: Kind3D; fallback: ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return <Stage3D {...props} onFail={() => setFailed(true)} />;
}

function Stage3D({
  kind,
  nameFont,
  headingFont,
  groomName,
  brideName,
  dateText,
  guestName,
  coverUrl,
  photoUrls,
  flowers,
  sealFinish,
  emboss,
  onFail,
}: OpeningProps & { kind: Kind3D; onFail: () => void }) {
  const { stage, open } = useOpening(...TIMING[kind]);
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ open(): void; dispose(): void } | null>(null);
  const [ready, setReady] = useState(false);

  // Dựng cảnh một lần khi gắn vào trang; dữ liệu thiệp không đổi trong lúc màn mở đầu hiển thị
  useEffect(() => {
    let disposed = false;
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    Promise.resolve()
      .then(() => {
        if (!hasWebGL()) throw new Error("no-webgl");
        return import("./three/run");
      })
      .then((m) =>
        m.run({
          canvas,
          host,
          kind,
          nameFont,
          headingFont,
          data: {
            groomName,
            brideName,
            dateText,
            guestName,
            sealFinish,
            emboss,
            flowers: (flowers?.length ? flowers : DEFAULT_FLOWERS).map(flowerUrl),
            photos: photoUrls?.length ? photoUrls : coverUrl ? [coverUrl] : [],
          },
          onReady: () => !disposed && setReady(true),
        }),
      )
      .then((a) => {
        if (disposed) a.dispose();
        else api.current = a;
      })
      .catch((e) => {
        if (process.env.NODE_ENV !== "production") console.warn("[Opening3D] dùng bản dự phòng:", e);
        if (!disposed) onFail();
      });
    return () => {
      disposed = true;
      api.current?.dispose();
      api.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ dựng một lần
  }, []);

  if (stage === "open") return null;

  const onOpen = () => {
    if (stage !== "closed") return;
    open();
    api.current?.open();
  };

  const closed = stage === "closed";
  // Rèm, cổng: nền trong suốt khi cảnh đã vẽ, để rèm kéo ra / cổng mở là lộ chính tấm thiệp
  const bg = (kind === "curtain" || FRAMED[kind]) && ready ? "transparent" : "var(--env)";
  const fadeText = `transition-opacity duration-500 ${closed ? "" : "opacity-0"}`;
  const shadow = "[text-shadow:0_1px_14px_rgba(0,0,0,0.55)]";

  return (
    <div
      ref={hostRef}
      className={`fixed inset-0 z-50 overflow-hidden transition-opacity duration-700 ${stage === "leaving" ? "opacity-0" : ""}`}
      style={{ color: LIGHT, background: bg }}
    >
      {kind === "heart" && <Cover url={coverUrl} opacity="opacity-25" />}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
        aria-hidden
      />
      <button type="button" onClick={onOpen} aria-label="Mở thiệp" className="absolute inset-0 z-10 cursor-pointer" />

      {kind === "emboss" ? (
        // Phong bì cách tân: tên, ngày đã in trên giấy; chỉ còn lời mời chạm ở đáy, mực sẫm trên giấy sáng
        <div className={`op-fit pointer-events-none relative z-20 flex h-full flex-col items-center justify-end px-6 pb-[4.5vh] text-center ${fadeText}`}>
          {guestName && (
            <p className={`${headingFont} op-on-light mb-2 text-xs font-semibold uppercase tracking-[0.3em] text-[var(--text)]`}>
              Gửi {guestName}
            </p>
          )}
          <p className={`${headingFont} op-on-light pulse-text text-[11px] font-semibold uppercase tracking-[0.35em] text-[var(--text)]`}>
            Chạm để mở thư
          </p>
        </div>
      ) : kind === "curtain" ? (
        <div className={`op-fit pointer-events-none relative z-20 flex h-full flex-col items-center justify-center px-6 text-center ${shadow} ${fadeText}`}>
          <p className={`${headingFont} text-[11px] uppercase tracking-[0.45em]`}>Thiệp mời cưới</p>
          <Sparkle />
          <h1 className={`${nameFont} text-[clamp(2.4rem,11vw,3rem)] leading-tight text-white sm:text-6xl`}>
            <span className="block">{groomName}</span>
            <span className="my-1 block text-3xl text-white/80">&amp;</span>
            <span className="block">{brideName}</span>
          </h1>
          <p className={`${headingFont} mt-5 tracking-[0.35em] text-white/90`}>{dateText}</p>
          <Guest nameFont={nameFont} guestName={guestName} className="mt-10" />
          <span className="mt-10 rounded-full border border-[var(--accent)] bg-black/25 px-7 py-3 text-sm uppercase tracking-[0.3em] text-white">
            Kéo rèm mở thiệp
          </span>
        </div>
      ) : kind === "doors" || kind === "iris" ? (
        // Cổng/ống kính: tên ở trên, lời mời ở dưới; giữa để trống cho vật thể. Dải tối mềm trên/dưới để chữ nổi
        <div
          className={`op-fit pointer-events-none relative z-20 flex h-full flex-col items-center justify-between bg-[linear-gradient(rgba(0,0,0,0.5),transparent_30%,transparent_68%,rgba(0,0,0,0.55))] px-6 pb-[6vh] pt-[6vh] text-center ${shadow} ${fadeText}`}
        >
          <div>
            <p className={`${headingFont} op-on-dark text-[11px] font-semibold uppercase tracking-[0.45em]`}>Thiệp mời cưới</p>
            <h1 className={`${nameFont} mt-3 text-4xl leading-tight text-white sm:text-5xl`}>
              {groomName} <span className="text-white/80">&amp;</span> {brideName}
            </h1>
            <p className={`${headingFont} mt-2 text-sm tracking-[0.35em] text-white/90`}>{dateText}</p>
          </div>
          <div>
            <Guest nameFont={nameFont} guestName={guestName} />
            <Hint>{FRAMED[kind]}</Hint>
          </div>
        </div>
      ) : (
        <div
          className={`op-fit pointer-events-none relative z-20 flex h-full flex-col items-center justify-between px-6 pb-[6vh] pt-[7vh] text-center ${ON_LIGHT[kind] ? "" : shadow} ${fadeText}`}
        >
          <p
            className={`${headingFont} text-[11px] font-semibold uppercase tracking-[0.45em] ${ON_LIGHT[kind]?.top ? "op-on-light text-[var(--text)]" : `op-on-dark ${ON_LIGHT[kind] ? shadow : ""}`}`}
          >
            {COPY[kind][0]}
          </p>
          {ON_LIGHT[kind]?.bottom ? (
            <div className="op-on-light">
              <p className={`${headingFont} op-soft text-xs font-semibold uppercase tracking-[0.3em]`}>Trân trọng kính mời</p>
              <p className={`${nameFont} mt-2 text-3xl text-[var(--text)]`}>{guestName || "Quý khách"}</p>
              <p className={`${headingFont} pulse-text mt-8 text-[11px] font-semibold uppercase tracking-[0.3em] text-[color-mix(in_oklab,var(--accent)_60%,var(--text))]`}>{COPY[kind][1]}</p>
            </div>
          ) : (
            <div>
              <Guest nameFont={nameFont} guestName={guestName} />
              <Hint>{COPY[kind][1]}</Hint>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
