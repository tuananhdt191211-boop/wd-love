/**
 * Bộ lọc ảnh lỗi chạy hoàn toàn trên trình duyệt của chủ album (ảnh không gửi đi đâu):
 * - mờ: phương sai Laplacian theo ô 4×4, lấy ô nét thứ hai (ảnh xóa phông vẫn có chủ thể nét), so với ngưỡng
 *   tuyệt đối và với trung vị của cả album
 * - quá tối / cháy sáng: biểu đồ độ sáng
 * - trùng / gần giống: dHash 64 bit, khác ≤ DUP_BITS bit và cùng tỷ lệ khung; giữ ảnh nét nhất trong nhóm
 * - nhắm mắt: MediaPipe Face Landmarker (blendshape eyeBlinkLeft/Right), chỉ xét mặt đủ lớn
 */

export type QcFlag = "blur" | "dark" | "bright" | "dup" | "eyes";

export const QC_LABEL: Record<QcFlag, string> = {
  blur: "Mờ / rung",
  dark: "Quá tối",
  bright: "Cháy sáng",
  dup: "Trùng / gần giống",
  eyes: "Nhắm mắt",
};

export const QC_LABEL_EN: Record<QcFlag, string> = {
  blur: "Blurry / shaky",
  dark: "Too dark",
  bright: "Blown out",
  dup: "Duplicate / near-duplicate",
  eyes: "Eyes closed",
};

/** p5 / p99: phân vị độ sáng (ảnh low-key cố ý vẫn có điểm sáng, ảnh thiếu sáng thì không) */
export type Metrics = { sharp: number; mean: number; p5: number; p99: number; brightFrac: number; hash: [number, number]; ratio: number };

const SIDE = 512;
const DUP_BITS = 6;

function canvas(w: number, h: number) {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
const ctx2d = (c: OffscreenCanvas | HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Tải ảnh thành ImageBitmap, thu nhỏ về `maxSide` nếu lớn hơn (mô hình khuôn mặt không cần ảnh to) */
export async function loadBitmap(url: string, maxSide?: number) {
  const res = await fetch(url, { cache: "force-cache" });
  if (!res.ok) throw new Error(String(res.status));
  const bmp = await createImageBitmap(await res.blob());
  if (!maxSide || Math.max(bmp.width, bmp.height) <= maxSide) return bmp;
  const k = maxSide / Math.max(bmp.width, bmp.height);
  const small = await createImageBitmap(bmp, { resizeWidth: Math.round(bmp.width * k), resizeHeight: Math.round(bmp.height * k), resizeQuality: "medium" });
  bmp.close();
  return small;
}

/** Độ nét, độ sáng, mã băm của một ảnh (thumb 640px, không watermark) */
export function measure(img: ImageBitmap): Metrics {
  const scale = Math.min(1, SIDE / Math.max(img.width, img.height));
  const w = Math.max(16, Math.round(img.width * scale));
  const h = Math.max(16, Math.round(img.height * scale));
  const c = canvas(w, h);
  const g = ctx2d(c);
  g.drawImage(img, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h).data;
  const gray = new Float32Array(w * h);
  let sum = 0;
  let bright = 0;
  const hist = new Uint32Array(256);
  for (let i = 0, j = 0; i < px.length; i += 4, j++) {
    const y = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    gray[j] = y;
    sum += y;
    hist[Math.min(255, Math.round(y))]++;
    if (y >= 250) bright++;
  }
  const n = w * h;
  const pct = (q: number) => {
    let acc = 0;
    for (let v = 0; v < 256; v++) if ((acc += hist[v]) >= q * n) return v;
    return 255;
  };

  // Laplacian 4 lân cận, phương sai theo từng ô 4×4
  const T = 4;
  const tSum = new Float64Array(T * T);
  const tSq = new Float64Array(T * T);
  const tCnt = new Uint32Array(T * T);
  for (let y = 1; y < h - 1; y++) {
    const ty = Math.min(T - 1, Math.floor((y * T) / h));
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap = gray[i - 1] + gray[i + 1] + gray[i - w] + gray[i + w] - 4 * gray[i];
      const t = ty * T + Math.min(T - 1, Math.floor((x * T) / w));
      tSum[t] += lap;
      tSq[t] += lap * lap;
      tCnt[t]++;
    }
  }
  const vars = Array.from(tSum, (s, t) => (tCnt[t] ? tSq[t] / tCnt[t] - (s / tCnt[t]) ** 2 : 0)).sort((a, b) => b - a);

  // dHash: thu về 9×8 xám, so từng điểm với điểm bên phải
  const hc = canvas(9, 8);
  const hg = ctx2d(hc);
  hg.drawImage(img, 0, 0, 9, 8);
  const hp = hg.getImageData(0, 0, 9, 8).data;
  const lum = (x: number, y: number) => {
    const i = (y * 9 + x) * 4;
    return 0.299 * hp[i] + 0.587 * hp[i + 1] + 0.114 * hp[i + 2];
  };
  let hi = 0;
  let lo = 0;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const bit = lum(x, y) > lum(x + 1, y) ? 1 : 0;
      const k = y * 8 + x;
      if (k < 32) hi = (hi | (bit << k)) >>> 0;
      else lo = (lo | (bit << (k - 32))) >>> 0;
    }
  }
  return { sharp: vars[1] ?? vars[0] ?? 0, mean: sum / n, p5: pct(0.05), p99: pct(0.99), brightFrac: bright / n, hash: [hi, lo], ratio: img.width / img.height };
}

const pop = (v: number) => {
  v = v - ((v >>> 1) & 0x55555555);
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
};
const hamming = (a: [number, number], b: [number, number]) => pop((a[0] ^ b[0]) >>> 0) + pop((a[1] ^ b[1]) >>> 0);

/** Từ số đo của cả album ra cờ lỗi từng ảnh; `dupOf`: ảnh trùng nào được giữ lại */
export function judge(rows: { id: string; m: Metrics; eyesClosed?: boolean }[]) {
  const sharps = rows.map((r) => r.m.sharp).sort((a, b) => a - b);
  const median = sharps[Math.floor(sharps.length / 2)] ?? 0;
  const flags = new Map<string, Set<QcFlag>>(rows.map((r) => [r.id, new Set<QcFlag>()]));
  const dupOf = new Map<string, string>();

  for (const r of rows) {
    const f = flags.get(r.id)!;
    const { sharp, mean, p5, p99, brightFrac } = r.m;
    // Thiếu sáng: cả vùng sáng nhất cũng tối (ảnh low-key cố ý, vd nhẫn trên nền đen, vẫn có điểm sáng nên không tính)
    if (p99 < 110 && mean < 70) f.add("dark");
    // Cháy sáng: nhiều vùng trắng xóa và không còn chỗ tối nào (ảnh high-key có chủ thể tối không tính)
    if ((brightFrac > 0.25 && p5 > 60) || mean > 232) f.add("bright");
    // Ảnh quá tối ít chi tiết nên đo độ nét không đáng tin: chỉ báo tối
    if (!f.has("dark") && (sharp < 30 || (rows.length >= 5 && sharp < median * 0.3 && sharp < 150))) f.add("blur");
    if (r.eyesClosed) f.add("eyes");
  }

  // Nhóm ảnh gần giống (union-find), giữ ảnh nét nhất và ít lỗi nhất
  const parent = rows.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      if (Math.abs(rows[i].m.ratio - rows[j].m.ratio) > 0.03) continue;
      if (hamming(rows[i].m.hash, rows[j].m.hash) <= DUP_BITS) parent[find(j)] = find(i);
    }
  }
  const groups = new Map<number, number[]>();
  rows.forEach((_, i) => groups.set(find(i), [...(groups.get(find(i)) ?? []), i]));
  for (const members of groups.values()) {
    if (members.length < 2) continue;
    const best = members.reduce((a, b) => {
      const fa = flags.get(rows[a].id)!.size;
      const fb = flags.get(rows[b].id)!.size;
      return fb < fa || (fb === fa && rows[b].m.sharp > rows[a].m.sharp) ? b : a;
    });
    for (const i of members) {
      if (i === best) continue;
      flags.get(rows[i].id)!.add("dup");
      dupOf.set(rows[i].id, rows[best].id);
    }
  }
  return { flags: new Map([...flags].map(([id, s]) => [id, [...s]])), dupOf };
}

/* ── Nhắm mắt: MediaPipe Face Landmarker, tải khi cần ── */
const MP_VERSION = "1.3.0";
const WASM_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`;
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

type Landmarker = { detect: (img: ImageBitmap) => { faceLandmarks: { x: number; y: number }[][]; faceBlendshapes: { categories: { categoryName: string; score: number }[] }[] }; close: () => void };

export async function loadEyeModel(): Promise<Landmarker> {
  const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks(WASM_BASE);
  const make = (delegate: "GPU" | "CPU") =>
    FaceLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: "IMAGE",
      numFaces: 8,
      outputFaceBlendshapes: true,
      minFaceDetectionConfidence: 0.5,
    });
  return (await make("GPU").catch(() => make("CPU"))) as unknown as Landmarker;
}

/** Có khuôn mặt đủ lớn (≥ 7% bề ngang ảnh) nhắm cả hai mắt không */
export function eyesClosed(model: Landmarker, img: ImageBitmap) {
  const r = model.detect(img);
  return r.faceLandmarks.some((pts, i) => {
    let min = 1;
    let max = 0;
    for (const p of pts) {
      if (p.x < min) min = p.x;
      if (p.x > max) max = p.x;
    }
    if (max - min < 0.07) return false;
    const cats = r.faceBlendshapes[i]?.categories ?? [];
    const score = (name: string) => cats.find((c) => c.categoryName === name)?.score ?? 0;
    return score("eyeBlinkLeft") > 0.6 && score("eyeBlinkRight") > 0.6;
  });
}
