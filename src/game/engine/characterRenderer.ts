import { Container, Graphics } from "pixi.js";
import type { EyeStyle, HairStyle, Outfit, StaffRole } from "../data/types";
import { defaultHairStyle, fnv } from "./look";

/**
 * Nhân vật chibi vẽ bằng PixiJS Graphics: đầu to ~1.3 lần thân, má hồng, mắt chớp,
 * tóc và phụ kiện khác nhau. Nhân viên mặc theo vai (đầu bếp, phục vụ, tạp vụ, hoạt náo),
 * khách ngẫu nhiên kiểu tóc, mũ, kính râm, túi xách theo mã khách (ổn định, không nhấp nháy).
 * Gốc tọa độ ở chân; bóng elip mềm alpha 0.22 dưới mỗi người.
 */

const OUT = 0x3f2e21;
const LINE = { width: 1.2, color: OUT, alpha: 0.6 } as const;

const hex = (c: string) => parseInt(c.replace("#", ""), 16);
function shade(c: string | number, f: number) {
  const n = typeof c === "number" ? c : hex(c);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return (r << 16) | (g << 8) | b;
}

const hash = fnv;

export interface CharacterLook {
  role: StaffRole | null;
  outfit: Outfit;
  pants: string;
  skin: string;
  hair: string;
  /** Mã để chọn kiểu tóc / phụ kiện ổn định */
  seed: string;
  /** Khách VIP (nhà phê bình): vương miện vàng + sổ tay */
  vip?: boolean;
}

const BAGS = [0xf472b6, 0x60a5fa, 0xfbbf24, 0x34d399, 0xa78bfa];

export const lookKey = (l: CharacterLook) => {
  const o = l.outfit;
  return `${l.role}:${o.hat}:${o.shirt}:${o.color}:${o.hairStyle ?? ""}:${o.hairColor ?? ""}:${o.eyeStyle ?? ""}:${o.apronColor ?? ""}:${o.skinTone ?? ""}:${l.vip ? 1 : 0}:${l.seed}`;
};

/** Kiểu mắt: chấm tròn, cười híp, nháy một bên, mi cong */
function drawEyes(g: Graphics, style: EyeStyle) {
  switch (style) {
    case "happy":
      for (const x of [0, 5]) g.moveTo(x - 1.6, 0.6).quadraticCurveTo(x, -1.6, x + 1.6, 0.6).stroke({ width: 1.3, color: 0x1c1917, cap: "round" });
      return;
    case "wink":
      g.ellipse(0, 0, 1.4, 1.9).fill(0x1c1917);
      g.circle(0.4, -0.7, 0.55).fill(0xffffff);
      g.moveTo(3.4, 0).lineTo(6.6, 0).stroke({ width: 1.3, color: 0x1c1917, cap: "round" });
      return;
    case "lash":
      for (const [x, rx] of [
        [0, 1.4],
        [5, 1.3],
      ]) {
        g.ellipse(x, 0, rx, 1.9).fill(0x1c1917);
        g.circle(x + 0.4, -0.7, 0.5).fill(0xffffff);
        g.moveTo(x + rx - 0.2, -1.2).lineTo(x + rx + 1.4, -2.4).stroke({ width: 0.9, color: 0x1c1917 });
      }
      return;
    default:
      g.ellipse(0, 0, 1.4, 1.9).fill(0x1c1917);
      g.ellipse(5, 0, 1.3, 1.8).fill(0x1c1917);
      g.circle(0.4, -0.7, 0.55).fill(0xffffff);
      g.circle(5.4, -0.7, 0.5).fill(0xffffff);
  }
}

export class Chibi {
  root = new Container();
  shadow = new Graphics();
  body = new Container();
  legL = new Graphics();
  legR = new Graphics();
  torso = new Graphics();
  head = new Container();
  eyes = new Graphics();
  /** Tay phải (vẫy khách, giơ khay) */
  arm = new Graphics();
  /** Dụng cụ theo vai: vá (đầu bếp), chổi (tạp vụ) */
  tool = new Graphics();
  carry = new Graphics();
  key: string;
  readonly role: StaffRole | null;
  private carryKey = "";
  private blinkAt: number;
  private phase: number;

  constructor(look: CharacterLook, key = "") {
    this.key = key;
    this.role = look.role;
    const h = hash(look.seed);
    this.phase = (h % 1000) / 160;
    this.blinkAt = 1 + (h % 400) / 100;
    const { outfit } = look;
    const hair: HairStyle = outfit.hairStyle ?? defaultHairStyle(look.seed, look.role);
    const c = outfit.color;
    const apron = outfit.apronColor ?? c;
    const skin = hex(outfit.skinTone ?? look.skin);

    this.shadow.ellipse(0, 0, 11, 4.5).fill({ color: 0x000000, alpha: 0.22 });

    // Chân ngắn + giày
    for (const [g, x] of [
      [this.legL, -5],
      [this.legR, 1],
    ] as const) {
      g.roundRect(x, -9, 4.5, 8, 2).fill(hex(look.pants)).stroke(LINE);
      g.roundRect(x - 0.6, -2.4, 5.8, 3, 1.5).fill(0x3f2e21);
    }

    // Thân tròn trịa
    const t = this.torso;
    const long = outfit.shirt === "aodai";
    const shirt = outfit.shirt === "apron" || outfit.shirt === "vest" ? "#fafaf9" : c;
    t.roundRect(-8, -22, 16, long ? 19 : 15, 7).fill(hex(shirt)).stroke(LINE);
    t.roundRect(-7, -20, 3, 9, 1.5).fill({ color: 0xffffff, alpha: 0.25 });
    // Tay trái cố định
    t.roundRect(-11, -20, 4.4, 9, 2.2).fill(shade(shirt, 0.9)).stroke(LINE);
    t.circle(-8.8, -10.6, 2.4).fill(skin).stroke(LINE);
    switch (outfit.shirt) {
      case "apron":
        t.roundRect(-6, -18, 12, 14, 3).fill(hex(apron)).stroke(LINE);
        t.roundRect(-3, -12, 6, 4, 1).fill(shade(apron, 0.85));
        break;
      case "vest":
        t.poly([-8, -21, -2, -21, -1, -8, -8, -8]).fill(hex(c));
        t.poly([8, -21, 2, -21, 1, -8, 8, -8]).fill(hex(c));
        break;
      case "aodai":
        t.poly([-7, -10, 7, -10, 9, -3, -9, -3]).fill(shade(c, 0.85)).stroke(LINE);
        t.roundRect(-2, -22, 4, 3, 1).fill(0xfde047);
        break;
      case "tee":
        t.roundRect(-3, -21, 6, 2.6, 1.3).fill({ color: 0xffffff, alpha: 0.7 });
        break;
    }
    // Đặc trưng theo vai
    if (look.role === "CHEF") {
      // Khăn quàng đỏ
      t.poly([-5, -22, 5, -22, 0, -17]).fill(0xdc2626).stroke(LINE);
      t.circle(0, -19.5, 1.6).fill(0xb91c1c);
      for (const y of [-15, -11]) t.circle(-2, y, 0.9).fill(0xa8a29e);
    } else if (look.role === "WAITER") {
      // Tạp dề dài + nơ
      if (outfit.shirt !== "apron") t.roundRect(-6.5, -14, 13, 11, 2.5).fill(hex(outfit.apronColor ?? "#ffffff")).stroke(LINE);
      t.poly([-4.5, -22.5, 0, -20.5, -4.5, -18.5]).fill(0x111827);
      t.poly([4.5, -22.5, 0, -20.5, 4.5, -18.5]).fill(0x111827);
      t.circle(0, -20.5, 1.2).fill(0x374151);
    } else if (look.role === "ENTERTAINER") {
      // Nơ cổ áo lấp lánh
      t.circle(0, -20, 2).fill(0xfde047).stroke(LINE);
    }

    // Tay phải riêng (xoay quanh vai)
    this.arm.roundRect(-2.2, -1, 4.4, 10, 2.2).fill(shade(shirt, 0.9)).stroke(LINE);
    this.arm.circle(0, 9.6, 2.4).fill(skin).stroke(LINE);
    this.arm.position.set(9, -19);

    // Đầu chibi
    const hd = new Graphics();
    const hairC = hex(outfit.hairColor ?? look.hair);
    // Tóc phía sau
    if (hair === "bob" || hair === "curly") hd.roundRect(-12, -12, 24, 15, 7).fill(hairC);
    if (hair === "pony") hd.ellipse(-11, -2, 4, 7).fill(hairC).stroke(LINE);
    if (hair === "bun") hd.circle(-8, -12, 4.6).fill(hairC).stroke(LINE);
    hd.circle(0, 0, 11).fill(skin).stroke(LINE);
    hd.ellipse(10.4, 1, 1.8, 2.6).fill(shade(skin, 0.92));
    // Má hồng
    hd.ellipse(2.5, 4, 2.6, 1.5).fill({ color: 0xfb7185, alpha: 0.55 });
    hd.ellipse(8.6, 3.8, 1.8, 1.4).fill({ color: 0xfb7185, alpha: 0.5 });
    // Miệng cười
    hd.moveTo(4.6, 5.2).quadraticCurveTo(6, 6.8, 7.4, 5.2).stroke({ width: 1.1, color: OUT, alpha: 0.85 });
    // Tóc phía trước
    switch (hair) {
      case "short":
        hd.poly([-11, -2, -10, -9, -4, -12, 4, -12, 10, -8, 11, -3, 6, -6, 0, -5, -6, -4]).fill(hairC).stroke(LINE);
        break;
      case "bob":
        hd.poly([-12, 3, -11, -8, -4, -12, 5, -12, 11, -7, 11, -2, 4, -6, -3, -5, -8, -2, -8, 3]).fill(hairC).stroke(LINE);
        break;
      case "pony":
      case "bun":
        hd.poly([-11, -1, -9, -9, -2, -12, 6, -11, 11, -6, 11, -2, 5, -7, -2, -6, -7, -3]).fill(hairC).stroke(LINE);
        break;
      case "spiky":
        hd.poly([-11, -1, -12, -8, -8, -9, -7, -14, -3, -10, 0, -15, 3, -10, 7, -13, 7, -8, 11, -7, 11, -2, 5, -6, -1, -5, -7, -3]).fill(hairC).stroke(LINE);
        break;
      case "curly":
        for (const [x, y, r] of [
          [-8, -7, 5],
          [-3, -10, 5],
          [3, -10, 5],
          [8, -7, 4.5],
          [-11, -1, 3.5],
        ])
          hd.circle(x, y, r).fill(hairC).stroke(LINE);
        break;
    }
    hd.ellipse(-3, -8, 3.5, 1.4).fill({ color: 0xffffff, alpha: 0.25 });
    // Mắt (lớp riêng để chớp)
    drawEyes(this.eyes, outfit.eyeStyle ?? "dot");
    this.eyes.position.set(3.4, 0.6);
    const acc = new Graphics();
    this.drawHeadwear(acc, look, h);
    this.head.addChild(hd, this.eyes, acc);
    this.head.position.set(0, -32);

    // Dụng cụ
    if (look.role === "CLEANER") {
      this.tool.moveTo(-12, -2).lineTo(-15, -32).stroke({ width: 2.4, color: 0x92400e });
      this.tool.poly([-15, -4, -8, -4, -6, 3, -17, 3]).fill(0xfacc15).stroke(LINE);
      for (const x of [-14, -11.5, -9]) this.tool.moveTo(x, -1).lineTo(x - 0.4, 3).stroke({ width: 0.8, color: 0xa16207 });
    } else if (look.role === "CHEF") {
      // Vá múc canh trên tay phải
      this.tool.moveTo(0, 0).lineTo(0, -12).stroke({ width: 1.8, color: 0x78716c });
      this.tool.ellipse(0, -13.5, 3.4, 2.2).fill(0xd6d3d1).stroke(LINE);
      this.tool.position.set(9, -10);
    }
    // Khách VIP cầm sổ tay ghi chép
    if (look.vip) {
      this.tool.roundRect(5, -16, 8, 10, 1.5).fill(0x7c2d12).stroke(LINE);
      this.tool.rect(6.5, -14.5, 5, 7).fill(0xfef3c7);
      for (const y of [-13, -11, -9]) this.tool.moveTo(7.2, y).lineTo(10.8, y).stroke({ width: 0.6, color: 0xa8a29e });
    }
    // Túi xách của khách
    if (!look.role && !look.vip && h % 10 < 3) {
      const bag = new Graphics();
      const bc = BAGS[(h >>> 4) % BAGS.length];
      bag.moveTo(-6, -21).lineTo(-10, -10).stroke({ width: 1.2, color: shade(bc, 0.6) });
      bag.roundRect(-13, -11, 7, 6, 2).fill(bc).stroke(LINE);
      this.torso.addChild(bag);
    }

    this.body.addChild(this.legL, this.legR, this.torso, this.head, this.tool, this.arm, this.carry);
    this.root.addChild(this.shadow, this.body);
  }

  private drawHeadwear(g: Graphics, look: CharacterLook, h: number) {
    const c = hex(look.outfit.color);
    let hat = look.outfit.hat;
    // Khách VIP đội vương miện vàng
    if (look.vip) {
      g.poly([-8, -9, -9, -19, -4.5, -13, 0, -21, 4.5, -13, 9, -19, 8, -9]).fill(0xfacc15).stroke({ width: 1.2, color: 0xa16207 });
      g.rect(-8, -11, 16, 2.4).fill(0xeab308);
      g.circle(0, -12.5, 1.6).fill(0xe11d48);
      for (const x of [-9, 0, 9]) g.circle(x, x === 0 ? -21 : -19, 1.4).fill(0xfef9c3);
      return;
    }
    // Khách: 30% đội mũ, 20% kính râm
    if (!look.role) {
      const r = h % 10;
      hat = r < 2 ? "cap" : r === 2 ? "beret" : "none";
    }
    // Tạp vụ không mũ thì quấn khăn
    if (look.role === "CLEANER" && hat === "none") hat = "bandana";
    switch (hat) {
      case "chef":
        // Mũ đầu bếp phồng có nếp gấp
        g.roundRect(-9, -14, 18, 6, 2).fill(0xf5f5f4).stroke(LINE);
        g.circle(-6, -18, 5.5).fill(0xffffff).stroke(LINE);
        g.circle(6, -18, 5.5).fill(0xffffff).stroke(LINE);
        g.circle(0, -21, 7).fill(0xffffff).stroke(LINE);
        g.rect(-8.4, -15, 16.8, 3).fill(0xffffff);
        for (const x of [-4, 0, 4]) g.moveTo(x, -14).lineTo(x, -9).stroke({ width: 0.8, color: 0xd6d3d1 });
        break;
      case "cap":
        g.ellipse(0, -8, 11, 6.5).fill(c).stroke(LINE);
        g.rect(-11, -8, 22, 3).fill(c);
        g.ellipse(9, -5, 7, 2.4).fill(shade(c, 0.8)).stroke(LINE);
        g.circle(0, -14, 1.4).fill(shade(c, 0.7));
        break;
      case "bandana":
        // Khăn trùm đầu
        g.ellipse(0, -7, 11.5, 6.5).fill(c).stroke(LINE);
        g.rect(-11.5, -7, 23, 3).fill(c);
        g.poly([-10, -4, -16, 1, -14, 3, -9, -1]).fill(shade(c, 0.85)).stroke(LINE);
        for (const [x, y] of [
          [-4, -9],
          [3, -10],
          [7, -6],
        ])
          g.circle(x, y, 1).fill(0xffffff);
        break;
      case "beret":
        g.ellipse(-1, -9, 12, 5).fill(c).stroke(LINE);
        g.circle(-1, -14, 1.5).fill(shade(c, 0.7));
        break;
      case "nonla":
        g.poly([-17, -5, 17, -5, 0, -24]).fill(0xfef3c7).stroke({ width: 1.2, color: 0xb08a4b });
        for (const [y, w] of [
          [-9, 13],
          [-14, 8.5],
          [-19, 4],
        ])
          g.moveTo(-w, y).lineTo(w, y).stroke({ width: 0.7, color: 0xd6b26b, alpha: 0.8 });
        g.moveTo(-9, -5).lineTo(-6, 6).stroke({ width: 0.7, color: 0xa16207, alpha: 0.6 });
        break;
      case "none":
        break;
    }
    if (look.role === "ENTERTAINER") {
      if (h % 2 === 0 && hat === "none") {
        // Mũ tiệc sọc
        g.poly([-6, -9, 6, -9, 1, -27]).fill(0xf472b6).stroke(LINE);
        g.moveTo(-3.4, -15).lineTo(4.2, -15).stroke({ width: 1.6, color: 0xfde047 });
        g.moveTo(-1.6, -21).lineTo(2.6, -21).stroke({ width: 1.4, color: 0x60a5fa });
        g.circle(1, -28, 2.4).fill(0xfde047).stroke(LINE);
      } else {
        // Tai thỏ hoặc tai mèo
        const bunny = h % 3 === 0;
        const ear = 0xffffff;
        if (bunny) {
          g.ellipse(-4, -18, 2.8, 8).fill(ear).stroke(LINE);
          g.ellipse(4, -19, 2.8, 8).fill(ear).stroke(LINE);
          g.ellipse(-4, -18, 1.3, 5.5).fill(0xfbcfe8);
          g.ellipse(4, -19, 1.3, 5.5).fill(0xfbcfe8);
        } else {
          g.poly([-9, -7, -7, -17, -2, -10]).fill(0x44403c).stroke(LINE);
          g.poly([9, -7, 7, -17, 2, -10]).fill(0x44403c).stroke(LINE);
          g.poly([-7.5, -9, -6.6, -14, -4, -10]).fill(0xfbcfe8);
          g.poly([7.5, -9, 6.6, -14, 4, -10]).fill(0xfbcfe8);
        }
      }
    }
    if (!look.role && (h >>> 8) % 5 === 0) {
      // Kính râm
      g.roundRect(1, -1.6, 5, 3.6, 1.5).fill(0x111827);
      g.roundRect(7, -1.6, 4.4, 3.6, 1.5).fill(0x111827);
      g.moveTo(6, 0).lineTo(7, 0).stroke({ width: 1, color: 0x111827 });
      g.moveTo(2, -1).lineTo(4, -1).stroke({ width: 0.8, color: 0xffffff, alpha: 0.6 });
    }
  }

  setCarry(key: string, draw: (g: Graphics) => void) {
    if (key === this.carryKey) return;
    this.carryKey = key;
    this.carry.clear();
    if (key) draw(this.carry);
  }

  /**
   * Chuyển động nhỏ mỗi khung hình: chớp mắt, đầu nhún, đầu bếp khuấy vá,
   * phục vụ giơ khay qua đầu khi đi, hoạt náo nhảy múa.
   */
  animate(time: number, s: { walking: boolean; sitting: boolean; waving: boolean; stirring: boolean; sweeping: boolean; trayUp: boolean; asleep: boolean }) {
    const t = time + this.phase;
    // Chớp mắt
    const cycle = t % (this.blinkAt + 2.2);
    this.eyes.scale.y = s.asleep ? 0.15 : cycle < 0.12 ? 0.15 : 1;
    this.head.rotation = s.asleep ? 0.25 : s.walking ? Math.sin(t * 9) * 0.05 : Math.sin(t * 1.6) * 0.03;
    this.head.y = -32 + (s.walking ? 0 : Math.sin(t * 2.2) * 0.5);
    // Tay phải và dụng cụ
    if (s.waving) {
      this.arm.rotation = -2.5 + Math.sin(t * 9) * 0.55;
      this.body.rotation = Math.sin(t * 4.5) * 0.12;
    } else if (s.trayUp) {
      this.arm.rotation = -2.9;
      this.body.rotation = 0;
    } else {
      this.arm.rotation = s.walking ? Math.sin(t * 9) * 0.35 : 0;
      this.body.rotation = 0;
    }
    if (this.role === "CHEF") this.tool.rotation = s.stirring ? Math.sin(t * 7) * 0.5 : Math.sin(t * 2) * 0.08;
    else if (this.role === "CLEANER") this.tool.rotation = s.sweeping ? Math.sin(t * 10) * 0.28 : 0;
    // Khay: giơ cao qua đầu khi phục vụ đi lại
    this.carry.position.set(s.trayUp ? -1 : 0, s.trayUp ? -30 : 0);
  }
}
