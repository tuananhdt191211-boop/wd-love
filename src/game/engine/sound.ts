/**
 * Âm thanh tự tổng hợp bằng Web Audio (không dùng file ghi âm): nhạc nền vòng lặp ngũ cung nhẹ
 * và hiệu ứng (đặt đồ, xèo xèo, ting, đồng xu, chuông VIP, đập chuột, kèn lên cấp).
 * Trình duyệt chỉ cho phát sau lần chạm đầu tiên, nên `unlock()` được gọi trong sự kiện chạm.
 * Cờ tắt nhạc / tắt hiệu ứng lưu trong localStorage.
 */

export type Sfx = "place" | "sizzle" | "ting" | "coin" | "vip" | "swat" | "levelup" | "click" | "error";

const BGM_KEY = "quan-nho:bgm-muted";
const SFX_KEY = "quan-nho:sfx-muted";

type Listener = () => void;

/** Giai điệu: bậc trong thang ngũ cung (C D E G A), -1 = nghỉ; 2 nhịp mỗi ô */
const MELODY = [0, 2, 4, 2, 3, 4, -1, 2, 1, 2, 0, -1, 4, 3, 2, 1, 0, 2, 4, 5, 4, 3, 2, -1, 1, 2, 3, 2, 1, 0, -1, -1];
const BASS = [0, 0, 3, 3, 4, 4, 0, 0];
const PENTA = [0, 2, 4, 7, 9, 12, 14];
const BEAT = 0.32;

function readFlag(key: string) {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeFlag(key: string, on: boolean) {
  try {
    if (on) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
  } catch {
    /* chế độ riêng tư: bỏ qua */
  }
}

const freq = (semi: number, base = 392) => base * Math.pow(2, semi / 12);

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private timer: number | null = null;
  private nextAt = 0;
  private step = 0;
  private listeners = new Set<Listener>();
  bgmMuted = false;
  sfxMuted = false;
  private loaded = false;

  private load() {
    if (this.loaded || typeof window === "undefined") return;
    this.loaded = true;
    this.bgmMuted = readFlag(BGM_KEY);
    this.sfxMuted = readFlag(SFX_KEY);
  }

  /** Trạng thái cho useSyncExternalStore */
  snapshot = () => {
    this.load();
    return `${this.bgmMuted ? 1 : 0}${this.sfxMuted ? 1 : 0}`;
  };

  subscribe = (fn: Listener) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  private emit() {
    for (const l of this.listeners) l();
  }

  /** Gọi trong sự kiện chạm/bấm đầu tiên */
  unlock() {
    this.load();
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.16;
      this.bgmGain.connect(this.master);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    if (!this.bgmMuted) this.startBgm();
  }

  setBgmMuted(m: boolean) {
    this.load();
    this.bgmMuted = m;
    writeFlag(BGM_KEY, m);
    if (m) this.stopBgm();
    else if (this.ctx) this.startBgm();
    this.emit();
  }

  setSfxMuted(m: boolean) {
    this.load();
    this.sfxMuted = m;
    writeFlag(SFX_KEY, m);
    this.emit();
  }

  /** Dừng hẳn khi rời trang */
  dispose() {
    this.stopBgm();
    if (this.ctx) void this.ctx.close();
    this.ctx = null;
    this.master = this.bgmGain = null;
  }

  /** Tạm dừng khi tab ẩn */
  pause(hidden: boolean) {
    if (!this.ctx) return;
    if (hidden) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  private startBgm() {
    if (!this.ctx || this.timer !== null) return;
    this.nextAt = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(this.schedule, 120);
    this.schedule();
  }

  private stopBgm() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  /** Lập lịch trước 0.4s để nhạc không giật khi tab bận */
  private schedule = () => {
    const ctx = this.ctx;
    if (!ctx || !this.bgmGain) return;
    while (this.nextAt < ctx.currentTime + 0.4) {
      const i = this.step % MELODY.length;
      const m = MELODY[i];
      if (m >= 0) this.note(this.bgmGain, freq(PENTA[m]), this.nextAt, BEAT * 1.6, "triangle", 0.5);
      if (i % 4 === 0) {
        const b = BASS[(i / 4) % BASS.length];
        this.note(this.bgmGain, freq(PENTA[b], 98), this.nextAt, BEAT * 3.4, "sine", 0.7);
      }
      if (i % 2 === 1) this.noise(this.bgmGain, this.nextAt, 0.04, 0.05, 6000);
      this.nextAt += BEAT;
      this.step++;
    }
  };

  private note(dest: AudioNode, f: number, at: number, dur: number, type: OscillatorType, vol: number, slideTo?: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(dest);
    o.start(at);
    o.stop(at + dur + 0.05);
  }

  private noise(dest: AudioNode, at: number, dur: number, vol: number, cutoff: number) {
    const ctx = this.ctx!;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f).connect(g).connect(dest);
    src.start(at);
  }

  play(s: Sfx) {
    this.load();
    if (this.sfxMuted || !this.ctx || !this.master || this.ctx.state !== "running") return;
    const t = this.ctx.currentTime + 0.01;
    const out = this.master;
    switch (s) {
      case "click":
        this.note(out, 880, t, 0.06, "square", 0.08);
        break;
      case "place":
        this.note(out, 180, t, 0.12, "sine", 0.5, 90);
        this.noise(out, t, 0.06, 0.12, 1500);
        break;
      case "sizzle":
        this.noise(out, t, 0.7, 0.14, 3500);
        this.noise(out, t + 0.15, 0.5, 0.08, 5000);
        break;
      case "ting":
        this.note(out, 1568, t, 0.5, "sine", 0.3);
        this.note(out, 2349, t + 0.04, 0.4, "sine", 0.12);
        break;
      case "coin":
        this.note(out, 988, t, 0.08, "square", 0.12);
        this.note(out, 1319, t + 0.07, 0.25, "square", 0.12);
        break;
      case "vip":
        for (const [k, f] of [523, 659, 784, 1047].entries()) this.note(out, f, t + k * 0.09, 0.6, "triangle", 0.25);
        this.note(out, 2093, t + 0.36, 0.9, "sine", 0.12);
        break;
      case "swat":
        this.noise(out, t, 0.09, 0.4, 600);
        this.note(out, 220, t, 0.12, "square", 0.15, 80);
        this.note(out, 1400, t + 0.1, 0.12, "sine", 0.12, 2200);
        break;
      case "levelup":
        for (const [k, f] of [523, 659, 784, 1047, 784, 1047, 1319].entries()) this.note(out, f, t + k * 0.11, k === 6 ? 0.9 : 0.2, "square", 0.1);
        for (const [k, f] of [262, 330, 392].entries()) this.note(out, f, t + 0.66 + k * 0.01, 0.9, "triangle", 0.18);
        break;
      case "error":
        this.note(out, 330, t, 0.14, "square", 0.08);
        this.note(out, 247, t + 0.12, 0.2, "square", 0.08);
        break;
    }
  }
}

/** Một bộ âm thanh dùng chung cho cả trang */
export const sound = new SoundEngine();
