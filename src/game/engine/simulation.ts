import { FURNITURE } from "../data/furniture";
import { RECIPES, dishExp, sellPrice } from "../data/recipes";
import type { CookSlotView, FloatingText, PlacedItem, SimCustomer, SimStaff, StaffView, Vec } from "../data/types";
import { cellsOf, type Cell } from "./iso";
import { adjacentCells, astar, buildGrid, findAvailableSeat, seatsOf, walkable, type Grid, type Seat } from "./pathfinding";
import { counterCapacity, isPile, patienceBonus } from "./rules";

/**
 * Mô phỏng quán (TypeScript thuần, không phụ thuộc PixiJS/React):
 * khách đi hai chiều trên vỉa hè → (hoạt náo viên vẫy thì rẽ vào nhiều hơn) → ngồi ghế sạch, gọi món, chờ →
 * đầu bếp mang mẻ chín ra quầy → phục vụ bưng món ra bàn → khách ăn, trả tiền, để lại đĩa bẩn →
 * tạp vụ (hoặc phục vụ khi không có tạp vụ) dọn đĩa đổ vào bồn rửa thì ghế mới đón khách.
 * Nhân viên mệt (< 20) tự vào WC / ghế nghỉ hồi +35; hết sạch thì ngủ gật tại chỗ.
 * Kết quả được gom lại (drain()) để gửi server theo lô; server kiểm lại mọi con số.
 */

export interface SimInit {
  gridSize: number;
  layout: readonly PlacedItem[];
  menuIds: readonly string[];
  popularity: number;
  slots: readonly CookSlotView[];
  staff: readonly StaffView[];
  /** Số mẻ đã nấu theo món (cấp món → giá bán) */
  mastery: Readonly<Record<string, number>>;
  /** Giờ đã căn theo server (ms) */
  clock: () => number;
  /** Chế độ tham quan: không gọi server, chỉ diễn */
  readOnly?: boolean;
  /** Đầu bếp bưng mẻ chín ra quầy: gọi server, true nếu thành công */
  collect?: (stoveUid: string) => Promise<boolean>;
}

export interface SimDrain {
  served: { recipeId: string; count: number }[];
  angryCount: number;
  energy: { staffId: string; spent: number }[];
  rested: { staffId: string; count: number }[];
}

export interface SimStatus {
  readyStoves: number;
  counterFull: boolean;
  waitingNoFood: number;
  sleeping: number;
  dirty: number;
  customers: number;
  seats: number;
}

const EAT_SECONDS = 4;
const PATIENCE = 40;
const REST_SECONDS = 6;
const COST = { collect: 3, serve: 2, clean: 1 } as const;

const SHIRTS = ["#ef4444", "#3b82f6", "#22c55e", "#a855f7", "#f97316", "#14b8a6", "#ec4899", "#eab308", "#6366f1", "#0ea5e9"];
const PANTS = ["#1e3a8a", "#374151", "#78350f", "#0f172a", "#44403c", "#1f2937"];
const HAIR = ["#1c1917", "#422006", "#57534e", "#7c2d12", "#a16207", "#d6d3d1"];
const SKIN = ["#fcd9b6", "#f1c29b", "#e0a878", "#c98d5b", "#ffe1c4"];

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const center = (c: Cell): Vec => ({ x: c.gx + 0.5, y: c.gy + 0.5 });
const cellAt = (v: Vec): Cell => ({ gx: Math.floor(v.x), gy: Math.floor(v.y) });
const key = (c: Cell) => c.gx * 64 + c.gy;

type Mover = { pos: Vec; path: Vec[]; step: number; facing: 1 | -1 };

function moveAlong(a: Mover, speed: number, dt: number) {
  let left = speed * dt;
  if (a.path.length) a.step += dt * speed * 5;
  while (left > 0 && a.path.length) {
    const t = a.path[0];
    const dx = t.x - a.pos.x;
    const dy = t.y - a.pos.y;
    const d = Math.hypot(dx, dy);
    const sx = dx - dy;
    if (Math.abs(sx) > 0.01) a.facing = sx > 0 ? 1 : -1;
    if (d <= left) {
      a.pos = { x: t.x, y: t.y };
      a.path.shift();
      left -= d;
    } else {
      a.pos = { x: a.pos.x + (dx / d) * left, y: a.pos.y + (dy / d) * left };
      left = 0;
    }
  }
  return a.path.length === 0;
}

export class Simulation {
  readonly n: number;
  readonly layout: readonly PlacedItem[];
  readonly readOnly: boolean;
  private grid: Grid;
  private seats: Seat[];
  private seatByChair: Map<string, Seat>;
  private items: Map<string, PlacedItem>;
  private door: PlacedItem | null;
  private counters: PlacedItem[];
  private trashes: PlacedItem[];
  private stoves: PlacedItem[];
  private rests: PlacedItem[];
  private mats: PlacedItem[];
  private capacity: number;
  private patienceExtra: number;
  private clock: () => number;
  private collectHook?: (stoveUid: string) => Promise<boolean>;

  menu: string[];
  popularity: number;
  mastery: Record<string, number>;
  stoveSlots = new Map<string, CookSlotView>();
  piles = new Map<string, number>();
  private reserved = new Map<string, number>();
  private collecting = new Set<string>();
  private restBusy = new Set<string>();

  customers: SimCustomer[] = [];
  staff: SimStaff[] = [];
  dirty = new Set<string>();
  private occupied = new Map<string, number>();
  private cleaning = new Set<string>();
  floats: FloatingText[] = [];

  private pendingServed = new Map<string, number>();
  private pendingAngry = 0;
  private pendingEnergy = new Map<string, number>();
  private pendingRested = new Map<string, number>();
  private entertainDebt = new Map<string, number>();
  unsyncedCoins = 0;
  unsyncedExp = 0;

  private nextId = 1;
  private spawnIn = 0.5;

  constructor(init: SimInit) {
    this.n = init.gridSize;
    this.layout = init.layout;
    this.readOnly = !!init.readOnly;
    this.clock = init.clock;
    this.collectHook = init.collect;
    this.menu = [...init.menuIds];
    this.popularity = init.popularity;
    this.mastery = { ...init.mastery };
    this.grid = buildGrid(this.n, this.layout);
    this.seats = seatsOf(this.layout);
    this.seatByChair = new Map(this.seats.map((s) => [s.chairUid, s]));
    this.items = new Map(this.layout.map((i) => [i.uid, i]));
    const ofKind = (k: string) => this.layout.filter((i) => FURNITURE[i.itemId]?.kind === k);
    this.door = ofKind("door")[0] ?? null;
    this.counters = ofKind("counter");
    this.trashes = ofKind("trash");
    this.stoves = ofKind("stove");
    this.rests = ofKind("rest");
    this.mats = ofKind("stage");
    this.capacity = counterCapacity(this.layout);
    this.patienceExtra = patienceBonus(this.layout);
    this.setSlots(init.slots);
    this.setStaff(init.staff);
  }

  /* ───────── Đồng bộ từ server ───────── */

  setSlots(slots: readonly CookSlotView[]) {
    this.stoveSlots.clear();
    this.piles.clear();
    for (const s of slots) {
      if (isPile(s)) {
        const left = s.servingsLeft - (this.pendingServed.get(s.recipeId) ?? 0);
        if (left > 0) this.piles.set(s.recipeId, left);
      } else this.stoveSlots.set(s.stoveUid, s);
    }
    for (const uid of [...this.collecting]) if (!this.stoveSlots.has(uid)) this.collecting.delete(uid);
  }

  setStaff(views: readonly StaffView[]) {
    const byId = new Map(this.staff.map((s) => [s.id, s]));
    this.staff = views.map((v) => {
      const old = byId.get(v.id);
      if (old) {
        if (old.role !== v.role) {
          this.release(old);
          old.task = { type: "idle" };
          old.path = [];
          old.carry = null;
        }
        Object.assign(old, { energy: v.energy, status: v.status, outfit: v.outfit, name: v.name, role: v.role });
        if (v.status === "RESTING") old.hidden = false;
        return old;
      }
      const sameRole = views.filter((x) => x.role === v.role);
      const s: SimStaff = {
        id: v.id,
        role: v.role,
        name: v.name,
        outfit: v.outfit,
        energy: v.energy,
        status: v.status,
        pos: { x: 0, y: 0 },
        path: [],
        task: { type: "idle" },
        carry: null,
        step: 0,
        facing: 1,
        asleep: false,
        hidden: false,
      };
      s.pos = center(this.homeOf(s, sameRole.indexOf(v)));
      return s;
    });
  }

  setMenu(menu: readonly string[]) {
    this.menu = [...menu];
  }

  drain(): SimDrain {
    const out: SimDrain = {
      served: [...this.pendingServed].map(([recipeId, count]) => ({ recipeId, count })),
      angryCount: this.pendingAngry,
      energy: [...this.pendingEnergy].map(([staffId, spent]) => ({ staffId, spent: Math.round(spent) })).filter((e) => e.spent > 0),
      rested: [...this.pendingRested].map(([staffId, count]) => ({ staffId, count })),
    };
    this.pendingServed.clear();
    this.pendingEnergy.clear();
    this.pendingRested.clear();
    this.pendingAngry = 0;
    this.unsyncedCoins = 0;
    this.unsyncedExp = 0;
    return out;
  }

  restore(d: SimDrain) {
    for (const s of d.served) this.pendingServed.set(s.recipeId, (this.pendingServed.get(s.recipeId) ?? 0) + s.count);
    for (const e of d.energy) this.pendingEnergy.set(e.staffId, (this.pendingEnergy.get(e.staffId) ?? 0) + e.spent);
    for (const r of d.rested) this.pendingRested.set(r.staffId, (this.pendingRested.get(r.staffId) ?? 0) + r.count);
    this.pendingAngry += d.angryCount;
    for (const s of d.served) {
      const r = RECIPES[s.recipeId];
      if (!r) continue;
      this.unsyncedCoins += sellPrice(r, this.mastery[r.id] ?? 0) * s.count;
      this.unsyncedExp += dishExp(r, this.mastery[r.id] ?? 0) * s.count;
    }
  }

  hasPending() {
    return this.pendingServed.size > 0 || this.pendingAngry > 0 || this.pendingEnergy.size > 0 || this.pendingRested.size > 0;
  }

  /* ───────── Truy vấn cho renderer / HUD ───────── */

  pileList() {
    return [...this.piles].map(([recipeId, left]) => ({ recipeId, left }));
  }

  tablePlates(): { cell: Cell; recipeId: string | null; dirty: boolean }[] {
    const out: { cell: Cell; recipeId: string | null; dirty: boolean }[] = [];
    for (const c of this.customers)
      if (c.state === "eating" && c.chairUid) {
        const s = this.seatByChair.get(c.chairUid);
        if (s) out.push({ cell: s.tableCell, recipeId: c.order, dirty: false });
      }
    for (const uid of this.dirty) {
      const s = this.seatByChair.get(uid);
      if (s && !this.staff.some((st) => st.task.type === "clean" && st.task.chairUid === uid && st.task.phase === "toTrash"))
        out.push({ cell: s.tableCell, recipeId: null, dirty: true });
    }
    return out;
  }

  stoveReady(uid: string) {
    const s = this.stoveSlots.get(uid);
    return !!s && (s.status === "READY" || s.finishAt <= this.clock());
  }

  status(): SimStatus {
    const ready = this.stoves.filter((s) => this.stoveReady(s.uid));
    return {
      readyStoves: ready.length,
      counterFull: ready.some((s) => !this.canPile(this.stoveSlots.get(s.uid)!.recipeId)),
      waitingNoFood: this.customers.filter((c) => c.state === "seated" && !c.waiterId && c.order && !this.piles.get(c.order)).length,
      sleeping: this.staff.filter((s) => s.asleep).length,
      dirty: this.dirty.size,
      customers: this.customers.filter((c) => c.state !== "passing").length,
      seats: this.seats.length,
    };
  }

  /* ───────── Vòng lặp ───────── */

  update(dtRaw: number) {
    const dt = Math.min(dtRaw, 0.1);
    this.spawn(dt);
    for (const c of [...this.customers]) this.updateCustomer(c, dt);
    for (const s of this.staff) this.updateStaff(s, dt);
    for (const f of this.floats) f.age += dt;
    if (this.floats.length) this.floats = this.floats.filter((f) => f.age < 1.6);
  }

  private float(pos: Vec, text: string, color: string, icon: FloatingText["icon"]) {
    this.floats.push({ id: this.nextId++, x: pos.x, y: pos.y, text, color, icon, age: 0 });
  }

  /* ───────── Khách ───────── */

  private takenChairs() {
    const s = new Set<string>(this.occupied.keys());
    for (const d of this.dirty) s.add(d);
    return s;
  }

  /** Quán "mở cửa" khi có món trong thực đơn đang bày trên quầy hoặc đang nấu */
  private isOpen() {
    return this.menu.some((id) => (this.piles.get(id) ?? 0) > 0 || [...this.stoveSlots.values()].some((s) => s.recipeId === id));
  }

  /** Hoạt náo viên đang đứng vẫy (còn sức) */
  private entertainers() {
    return this.staff.filter((s) => s.role === "ENTERTAINER" && s.status === "WORKING" && !s.asleep && !s.hidden && s.task.type === "entertain" && !s.path.length).length;
  }

  private spawn(dt: number) {
    this.spawnIn -= dt;
    if (this.spawnIn > 0) return;
    const hype = this.entertainers();
    this.spawnIn = (1.2 + Math.random() * 1.6) / (1 + 0.3 * Math.min(hype, 2));
    if (this.customers.filter((c) => c.state === "passing").length >= 12) return;
    const fromLeft = Math.random() < 0.5;
    const y = this.n + 0.55 + (Math.random() - 0.5) * 0.45;
    const startX = fromLeft ? -5 : this.n + 5;
    const endX = fromLeft ? this.n + 5 : -5;
    const base = 0.15 + (this.popularity / 100) * 0.55;
    const chance = this.door && this.isOpen() ? Math.min(0.95, base + 0.12 * Math.min(hype, 2)) : 0;
    const wantsIn = Math.random() < chance;
    this.customers.push({
      id: this.nextId++,
      pos: { x: startX, y },
      path: wantsIn && this.door ? [{ x: this.door.gx + 0.5, y }] : [{ x: endX, y }],
      state: "passing",
      wantsIn,
      shirt: pick(SHIRTS),
      pants: pick(PANTS),
      hair: pick(HAIR),
      skin: pick(SKIN),
      chairUid: null,
      order: null,
      patience: PATIENCE,
      maxPatience: PATIENCE,
      waiterId: null,
      timer: 0,
      angry: false,
      step: Math.random() * 10,
      facing: fromLeft ? 1 : -1,
    });
  }

  private walkOff(c: SimCustomer) {
    c.path.push({ x: Math.random() < 0.5 ? -5 : this.n + 5, y: this.n + 0.55 });
  }

  private updateCustomer(c: SimCustomer, dt: number) {
    switch (c.state) {
      case "passing": {
        if (!moveAlong(c, 1.5, dt)) return;
        if (c.wantsIn && this.door) {
          c.wantsIn = false;
          const seat = findAvailableSeat(this.n, this.layout, this.takenChairs());
          const route = seat ? astar(this.grid, { gx: this.door.gx, gy: this.door.gy }, [seat.chair]) : null;
          if (seat && route) {
            this.occupied.set(seat.chairUid, c.id);
            c.chairUid = seat.chairUid;
            c.state = "walkIn";
            c.path = route.map(center);
            return;
          }
          this.walkOff(c);
          return;
        }
        this.customers = this.customers.filter((x) => x !== c);
        return;
      }
      case "walkIn": {
        if (!moveAlong(c, 1.6, dt)) return;
        const seat = c.chairUid ? this.seatByChair.get(c.chairUid) : null;
        if (seat) c.facing = seat.dir.gx - seat.dir.gy >= 0 ? 1 : -1;
        c.state = "seated";
        c.order = this.chooseOrder();
        c.patience = c.maxPatience = PATIENCE + Math.round(this.popularity / 10) + this.patienceExtra;
        return;
      }
      case "seated": {
        if (c.waiterId) return;
        c.patience -= dt;
        if (c.patience > 0) return;
        c.angry = true;
        this.pendingAngry += 1;
        this.float(c.pos, "-1", "#e11d48", "star");
        this.leave(c, false);
        return;
      }
      case "eating": {
        c.timer -= dt;
        if (c.timer > 0) return;
        const r = c.order ? RECIPES[c.order] : null;
        if (r) {
          const m = this.mastery[r.id] ?? 0;
          this.float({ x: c.pos.x, y: c.pos.y - 0.2 }, `+${sellPrice(r, m)}`, "#b45309", "coin");
          this.float({ x: c.pos.x + 0.35, y: c.pos.y + 0.35 }, `+${dishExp(r, m)} EXP`, "#7c3aed", "none");
        }
        this.leave(c, true);
        return;
      }
      case "leaving": {
        if (!moveAlong(c, 1.6, dt)) return;
        this.customers = this.customers.filter((x) => x !== c);
      }
    }
  }

  private chooseOrder() {
    const menu = this.menu.filter((id) => RECIPES[id]);
    if (!menu.length) return null;
    const inStock = menu.filter((id) => (this.piles.get(id) ?? 0) - (this.reserved.get(id) ?? 0) > 0);
    if (inStock.length && Math.random() < 0.85) return pick(inStock);
    return pick(menu);
  }

  private leave(c: SimCustomer, dirtyPlate: boolean) {
    if (c.chairUid) {
      this.occupied.delete(c.chairUid);
      if (dirtyPlate) this.dirty.add(c.chairUid);
    }
    c.state = "leaving";
    c.path = [];
    const seat = c.chairUid ? this.seatByChair.get(c.chairUid) : null;
    if (seat && this.door) {
      const route = astar(this.grid, seat.chair, [{ gx: this.door.gx, gy: this.door.gy }]);
      if (route) c.path = route.slice(1).map(center);
    }
    c.path.push({ x: (this.door?.gx ?? 0) + 0.5, y: this.n + 0.55 });
    this.walkOff(c);
  }

  /* ───────── Nhân viên ───────── */

  /** Ô kề đồ vật, ưu tiên phía trước (gần người xem) để nhân viên không bị đồ che */
  private frontCells(item: PlacedItem | undefined) {
    if (!item) return [];
    return adjacentCells(this.grid, cellsOf(item, FURNITURE[item.itemId]!)).sort((a, b) => b.gx + b.gy - (a.gx + a.gy));
  }

  private homeOf(s: Pick<SimStaff, "role">, iRaw: number): Cell {
    const i = Math.max(0, iRaw);
    const nth = (list: PlacedItem[], avoid: Set<number>) => {
      const item = list[i % Math.max(1, list.length)];
      const adj = this.frontCells(item).filter((c) => !avoid.has(key(c)));
      return adj[Math.floor(i / Math.max(1, list.length)) % Math.max(1, adj.length)];
    };
    const chefSpots = new Set(this.stoves.map((st) => this.frontCells(st)[0]).filter(Boolean).map(key));
    switch (s.role) {
      case "CHEF":
        return nth(this.stoves, new Set()) ?? this.anyFree(i);
      case "WAITER":
        return nth(this.counters, chefSpots) ?? this.anyFree(i + 3);
      case "CLEANER":
        return nth(this.trashes, chefSpots) ?? this.anyFree(i + 5);
      case "ENTERTAINER": {
        const mat = this.mats[i % Math.max(1, this.mats.length)];
        if (mat) return { gx: mat.gx, gy: mat.gy };
        return this.door ? { gx: this.door.gx, gy: this.door.gy } : this.anyFree(i + 7);
      }
    }
  }

  private anyFree(seed: number): Cell {
    const free: Cell[] = [];
    for (let x = 0; x < this.n; x++) for (let y = 0; y < this.n; y++) if (walkable(this.grid, { gx: x, gy: y })) free.push({ gx: x, gy: y });
    return free[seed % Math.max(1, free.length)] ?? { gx: 0, gy: 0 };
  }

  private routeToItem(s: SimStaff, item: PlacedItem | undefined, near?: Cell) {
    if (!item) return null;
    const def = FURNITURE[item.itemId];
    if (!def) return null;
    let goals = near ? adjacentCells(this.grid, [near]) : [];
    if (!goals.length) goals = adjacentCells(this.grid, cellsOf(item, def));
    const route = astar(this.grid, cellAt(s.pos), goals);
    return route ? route.slice(1).map(center) : null;
  }

  private nearest(s: SimStaff, list: readonly PlacedItem[]) {
    let best: PlacedItem | undefined;
    let bestD = Infinity;
    for (const it of list) {
      const d = Math.abs(it.gx - s.pos.x) + Math.abs(it.gy - s.pos.y);
      if (d < bestD) [best, bestD] = [it, d];
    }
    return best;
  }

  private canPile(recipeId: string) {
    if (this.piles.has(recipeId)) return true;
    const pending = new Set([...this.collecting].map((u) => this.stoveSlots.get(u)?.recipeId).filter((r): r is string => !!r && !this.piles.has(r)));
    pending.delete(recipeId);
    return this.piles.size + pending.size < this.capacity;
  }

  private spend(s: SimStaff, cost: number) {
    s.energy = Math.max(0, s.energy - cost);
    this.pendingEnergy.set(s.id, (this.pendingEnergy.get(s.id) ?? 0) + cost);
  }

  private speed(s: SimStaff) {
    return 2.3 * (s.energy < 20 ? 0.55 : 1);
  }

  private cleanerWorking() {
    return this.staff.some((s) => s.role === "CLEANER" && s.status === "WORKING" && s.energy > 0);
  }

  private release(s: SimStaff) {
    const t = s.task;
    if (t.type === "clean") this.cleaning.delete(t.chairUid);
    if (t.type === "rest") this.restBusy.delete(t.itemUid);
    if (t.type === "collect") this.collecting.delete(t.stoveUid);
    if (t.type === "serve") {
      const c = this.customers.find((x) => x.id === t.customerId);
      if (c && t.phase === "toCounter") {
        c.waiterId = null;
        this.reserved.set(t.recipeId, Math.max(0, (this.reserved.get(t.recipeId) ?? 0) - 1));
      }
    }
  }

  private updateStaff(s: SimStaff, dt: number) {
    if (s.status === "RESTING") {
      s.asleep = false;
      s.hidden = false;
      s.energy = Math.min(100, s.energy + dt / 18);
      return;
    }
    const t = s.task;
    if (t.type === "rest" && t.phase === "inside") {
      t.timer -= dt;
      if (t.timer > 0) return;
      const item = this.items.get(t.itemUid);
      const gain = FURNITURE[item?.itemId ?? ""]?.restEnergy ?? 35;
      s.energy = Math.min(100, s.energy + gain);
      s.hidden = false;
      this.restBusy.delete(t.itemUid);
      this.pendingRested.set(s.id, (this.pendingRested.get(s.id) ?? 0) + 1);
      this.float(s.pos, `+${gain}`, "#0284c7", "none");
      return this.done(s);
    }
    if (t.type === "entertain") {
      // Đứng vẫy khách: mất 1 năng lượng mỗi 10 giây
      if (!s.path.length) {
        const debt = (this.entertainDebt.get(s.id) ?? 0) + dt / 10;
        if (debt >= 1) {
          this.spend(s, 1);
          this.entertainDebt.set(s.id, debt - 1);
        } else this.entertainDebt.set(s.id, debt);
        if (s.energy < 20 && this.rests.length) this.done(s);
        else if (s.energy <= 0) {
          s.asleep = true;
          this.done(s);
        }
      }
    }
    if (s.task.type === "idle") {
      s.asleep = s.energy <= 0;
      if (s.asleep) return;
      this.assign(s);
    }
    if (moveAlong(s, this.speed(s), dt)) this.arrive(s);
  }

  /** Nhân viên mệt tự tìm WC / ghế nghỉ còn trống */
  private tryRest(s: SimStaff) {
    if (s.energy >= 20) return false;
    for (const item of this.rests) {
      if (this.restBusy.has(item.uid)) continue;
      const route = this.routeToItem(s, item);
      if (!route) continue;
      this.restBusy.add(item.uid);
      s.task = { type: "rest", itemUid: item.uid, phase: "go", timer: REST_SECONDS };
      s.path = route;
      return true;
    }
    return false;
  }

  private assign(s: SimStaff) {
    if (this.readOnly) {
      if (s.role === "ENTERTAINER") return this.goEntertain(s);
      if (!s.path.length && Math.random() < 0.004) this.wander(s);
      return;
    }
    if (this.tryRest(s)) return;
    if (s.role === "CHEF") {
      for (const stove of this.stoves) {
        const slot = this.stoveSlots.get(stove.uid);
        if (!slot || this.collecting.has(stove.uid) || !this.stoveReady(stove.uid) || !this.canPile(slot.recipeId)) continue;
        if (this.staff.some((o) => o.task.type === "collect" && o.task.stoveUid === stove.uid)) continue;
        const route = this.routeToItem(s, stove);
        if (!route) continue;
        s.task = { type: "collect", stoveUid: stove.uid, phase: "toStove" };
        s.path = route;
        return;
      }
      return this.goHome(s);
    }
    if (s.role === "ENTERTAINER") return this.goEntertain(s);
    if (s.role === "WAITER") {
      const waiting = this.customers
        .filter((c) => c.state === "seated" && !c.waiterId && c.order && (this.piles.get(c.order) ?? 0) - (this.reserved.get(c.order) ?? 0) > 0)
        .sort((a, b) => a.patience - b.patience);
      for (const c of waiting) {
        const route = this.routeToItem(s, this.nearest(s, this.counters));
        if (!route) break;
        c.waiterId = s.id;
        this.reserved.set(c.order!, (this.reserved.get(c.order!) ?? 0) + 1);
        s.task = { type: "serve", customerId: c.id, recipeId: c.order!, phase: "toCounter" };
        s.path = route;
        return;
      }
    }
    // Dọn đĩa: tạp vụ, hoặc phục vụ khi quán không có tạp vụ đang làm
    if (s.role === "CLEANER" || (s.role === "WAITER" && !this.cleanerWorking())) {
      for (const chairUid of this.dirty) {
        if (this.cleaning.has(chairUid)) continue;
        const seat = this.seatByChair.get(chairUid);
        const route = seat ? this.routeToItem(s, this.items.get(seat.tableUid), seat.tableCell) : null;
        if (!route) continue;
        this.cleaning.add(chairUid);
        s.task = { type: "clean", chairUid, phase: "toTable" };
        s.path = route;
        return;
      }
    }
    this.goHome(s);
  }

  private goEntertain(s: SimStaff) {
    const idx = this.staff.filter((x) => x.role === "ENTERTAINER").indexOf(s);
    const mat = this.mats[Math.max(0, idx) % Math.max(1, this.mats.length)];
    const here = cellAt(s.pos);
    s.task = { type: "entertain" };
    if (mat) {
      if (here.gx === mat.gx && here.gy === mat.gy) return;
      const route = astar(this.grid, here, [{ gx: mat.gx, gy: mat.gy }]);
      s.path = route ? route.slice(1).map(center) : [];
      return;
    }
    // Không có thảm: đứng trên vỉa hè cạnh cửa
    if (!this.door) return;
    const spot = { x: this.door.gx + 1.5 + idx * 0.8, y: this.n + 0.25 };
    if (Math.hypot(s.pos.x - spot.x, s.pos.y - spot.y) < 0.1) return;
    if (s.pos.y > this.n) {
      s.path = [spot];
      return;
    }
    const route = astar(this.grid, here, [{ gx: this.door.gx, gy: this.door.gy }]);
    s.path = [...(route ? route.slice(1).map(center) : []), { x: this.door.gx + 0.5, y: this.n + 0.25 }, spot];
  }

  private goHome(s: SimStaff) {
    if (s.path.length) return;
    const sameRole = this.staff.filter((x) => x.role === s.role);
    const home = this.homeOf(s, sameRole.indexOf(s));
    const here = cellAt(s.pos);
    if (here.gx === home.gx && here.gy === home.gy) {
      if (Math.random() < 0.002) this.wander(s);
      return;
    }
    const route = astar(this.grid, here, [home]);
    if (route) s.path = route.slice(1).map(center);
  }

  private wander(s: SimStaff) {
    const opts = adjacentCells(this.grid, [cellAt(s.pos)]);
    if (opts.length) s.path = [center(pick(opts))];
  }

  private arrive(s: SimStaff) {
    const t = s.task;
    if (t.type === "rest") {
      if (t.phase === "go") {
        s.task = { ...t, phase: "inside", timer: REST_SECONDS };
        s.hidden = true;
      }
      return;
    }
    if (t.type === "collect") {
      const stove = this.items.get(t.stoveUid);
      const slot = this.stoveSlots.get(t.stoveUid);
      if (t.phase === "toStove") {
        if (!slot || !this.stoveReady(t.stoveUid)) return this.done(s);
        s.carry = { kind: "pot", recipeId: slot.recipeId };
        this.collecting.add(t.stoveUid);
        const route = this.routeToItem(s, this.nearest(s, this.counters));
        if (!route) {
          this.collecting.delete(t.stoveUid);
          return this.done(s);
        }
        s.task = { ...t, phase: "toCounter" };
        s.path = route;
        return;
      }
      this.spend(s, COST.collect);
      const uid = t.stoveUid;
      this.done(s);
      if (!stove || !this.collectHook) {
        this.collecting.delete(uid);
        return;
      }
      this.collectHook(uid)
        .then((ok) => {
          if (!ok) this.collecting.delete(uid);
        })
        .catch(() => this.collecting.delete(uid));
      return;
    }
    if (t.type === "serve") {
      const c = this.customers.find((x) => x.id === t.customerId);
      if (t.phase === "toCounter") {
        this.reserved.set(t.recipeId, Math.max(0, (this.reserved.get(t.recipeId) ?? 0) - 1));
        const left = this.piles.get(t.recipeId) ?? 0;
        if (!c || c.state !== "seated" || left <= 0) {
          if (c) c.waiterId = null;
          return this.done(s);
        }
        if (left <= 1) this.piles.delete(t.recipeId);
        else this.piles.set(t.recipeId, left - 1);
        this.pendingServed.set(t.recipeId, (this.pendingServed.get(t.recipeId) ?? 0) + 1);
        const r = RECIPES[t.recipeId];
        if (r) {
          this.unsyncedCoins += sellPrice(r, this.mastery[r.id] ?? 0);
          this.unsyncedExp += dishExp(r, this.mastery[r.id] ?? 0);
        }
        s.carry = { kind: "dish", recipeId: t.recipeId };
        const seat = c.chairUid ? this.seatByChair.get(c.chairUid) : undefined;
        const route = seat ? this.routeToItem(s, this.items.get(seat.tableUid), seat.tableCell) : null;
        s.task = { ...t, phase: "toTable" };
        s.path = route ?? [];
        return;
      }
      if (c && c.state === "seated") {
        c.state = "eating";
        c.timer = EAT_SECONDS;
      }
      this.spend(s, COST.serve);
      return this.done(s);
    }
    if (t.type === "clean") {
      if (t.phase === "toTable") {
        if (!this.dirty.has(t.chairUid)) {
          this.cleaning.delete(t.chairUid);
          return this.done(s);
        }
        s.carry = { kind: "dirty" };
        const route = this.routeToItem(s, this.nearest(s, this.trashes));
        s.task = { ...t, phase: "toTrash" };
        s.path = route ?? [];
        return;
      }
      this.dirty.delete(t.chairUid);
      this.cleaning.delete(t.chairUid);
      this.spend(s, COST.clean);
      return this.done(s);
    }
  }

  private done(s: SimStaff) {
    s.task = { type: "idle" };
    s.carry = null;
    s.path = [];
  }
}
