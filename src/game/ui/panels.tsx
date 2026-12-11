"use client";

import { useState } from "react";
import { FURNITURE, FURNITURE_LIST, SELL_RATE } from "../data/furniture";
import { INGREDIENTS } from "../data/ingredients";
import { FEED_COST, STAFF_HIRE_COST, STAFF_ROLE_LABEL, levelDef } from "../data/levels";
import { MAX_DISH_LEVEL, RECIPES, RECIPE_LIST, dishLevel, dishNextIn, sellPrice } from "../data/recipes";
import { THEME_LIST } from "../data/themes";
import type { CookSlotView, DailyReward, FurnitureKind, HatStyle, InventoryItem, Outfit, PlacedItem, PlayerView, RecipeDef, ShirtStyle, StaffRole, StaffView } from "../data/types";
import { layoutCost, menuLimit, missingFor, type Owned, type Pantry } from "../engine/rules";
import { duration, fmt } from "./api";
import { EnergyBar, Sheet } from "./Hud";
import { BoxIcon, CoinIcon, DishIcon, IngDot, RotateIcon } from "./icons";

const btn = "inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-black transition disabled:opacity-40";
const primary = `${btn} bg-gradient-to-r from-rose-500 to-orange-400 text-white shadow`;
const soft = `${btn} bg-amber-100 text-amber-900 hover:bg-amber-200`;
const ghost = `${btn} bg-stone-100 text-stone-700 hover:bg-stone-200`;

function Price({ n, sign = "" }: { n: number; sign?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {sign}
      {fmt(n)}
      <CoinIcon className="size-3.5" />
    </span>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-2 mt-4 text-xs font-black uppercase tracking-wider text-stone-500 first:mt-0">{children}</h3>;
}

/* ───────── Thực đơn & Bếp ───────── */

export function MenuPanel(props: {
  level: number;
  coins: number;
  pantry: Pantry;
  mastery: Record<string, number>;
  onGoPantry: () => void;
  menuIds: string[];
  layout: PlacedItem[];
  slots: CookSlotView[];
  piles: { recipeId: string; left: number }[];
  now: number;
  focusStove: string | null;
  busy: boolean;
  onClose: () => void;
  onSaveMenu: (ids: string[]) => void;
  onCook: (stoveUid: string, recipeId: string) => void;
  onCollect: (stoveUid: string) => void;
  onDiscard: (recipeId: string) => void;
}) {
  const [menu, setMenu] = useState(props.menuIds);
  const [open, setOpen] = useState<string | null>(props.focusStove);
  const max = menuLimit(props.level);
  const changed = menu.join() !== props.menuIds.join();
  const unlocked = RECIPE_LIST.filter((r) => r.unlockLevel <= props.level);
  const stoves = props.layout.filter((i) => FURNITURE[i.itemId]?.kind === "stove");
  const toggle = (id: string) => setMenu((m) => (m.includes(id) ? m.filter((x) => x !== id) : m.length >= max ? m : [...m, id]));
  const cookList = [...unlocked].sort((a, b) => Number(menu.includes(b.id)) - Number(menu.includes(a.id)));

  return (
    <Sheet title="Thực đơn & Bếp" onClose={props.onClose}>
      <SectionTitle>Bếp ({stoves.length})</SectionTitle>
      <ul className="space-y-2">
        {stoves.map((s, i) => {
          const def = FURNITURE[s.itemId]!;
          const slot = props.slots.find((x) => x.stoveUid === s.uid);
          const r = slot ? RECIPES[slot.recipeId] : undefined;
          const ready = slot && (slot.status === "READY" || slot.finishAt <= props.now);
          return (
            <li key={s.uid} className="rounded-2xl bg-amber-50 p-3 ring-1 ring-amber-100">
              <div className="flex items-center gap-2">
                <p className="flex-1 text-sm font-black text-stone-800">
                  Bếp {i + 1} <span className="font-semibold text-stone-500">· {def.name}</span>
                </p>
                {!slot && (
                  <button type="button" className={soft} onClick={() => setOpen(open === s.uid ? null : s.uid)}>
                    {open === s.uid ? "Đóng" : "Chọn món nấu"}
                  </button>
                )}
              </div>
              {slot && r && (
                <div className="mt-2 flex items-center gap-3">
                  <DishIcon {...r} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-stone-800">{r.name}</p>
                    {ready ? (
                      <p className="text-xs font-bold text-emerald-600">Đã chín · đầu bếp sẽ bưng ra quầy</p>
                    ) : (
                      <>
                        <span className="mt-1 block h-2 overflow-hidden rounded-full bg-stone-200">
                          <span className="block h-full bg-amber-500" style={{ width: `${Math.min(100, ((props.now - slot.startedAt) / Math.max(1, slot.finishAt - slot.startedAt)) * 100)}%` }} />
                        </span>
                        <p className="mt-0.5 text-xs font-semibold text-stone-500">Còn {duration(Math.max(0, (slot.finishAt - props.now) / 1000))}</p>
                      </>
                    )}
                  </div>
                  {ready && (
                    <button type="button" className={primary} disabled={props.busy} onClick={() => props.onCollect(s.uid)}>
                      Bưng ra quầy
                    </button>
                  )}
                </div>
              )}
              {!slot && open === s.uid && (
                <ul className="mt-2 space-y-1.5">
                  {cookList.map((rc) => {
                    const missing = missingFor(props.pantry, rc.ingredientsReq);
                    return (
                      <RecipeRow key={rc.id} r={rc} speed={def.cookSpeed ?? 1} inMenu={menu.includes(rc.id)} cooked={props.mastery[rc.id] ?? 0} pantry={props.pantry}>
                        {missing.length ? (
                          <button type="button" className={soft} onClick={props.onGoPantry}>
                            Thiếu đồ
                          </button>
                        ) : (
                          <button type="button" className={primary} disabled={props.busy || props.coins < rc.costCoins} onClick={() => props.onCook(s.uid, rc.id)}>
                            Nấu <Price n={rc.costCoins} sign="-" />
                          </button>
                        )}
                      </RecipeRow>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      <SectionTitle>Trên quầy ra món</SectionTitle>
      {props.piles.length ? (
        <ul className="space-y-1.5">
          {props.piles.map((p) => {
            const r = RECIPES[p.recipeId];
            if (!r) return null;
            return (
              <li key={p.recipeId} className="flex items-center gap-2 rounded-2xl bg-white p-2 ring-1 ring-stone-100">
                <DishIcon {...r} className="size-8" />
                <p className="flex-1 text-sm font-bold text-stone-800">
                  {r.name} <span className="text-stone-500">· còn {p.left} suất</span>
                  {!menu.includes(r.id) && <span className="block text-[11px] font-semibold text-rose-600">Chưa có trong thực đơn, khách sẽ không gọi</span>}
                </p>
                <button
                  type="button"
                  className={ghost}
                  disabled={props.busy}
                  onClick={() => {
                    if (window.confirm(`Bỏ ${p.left} suất ${r.name} khỏi quầy?`)) props.onDiscard(r.id);
                  }}
                >
                  Bỏ
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-stone-500">Quầy trống. Nấu món, đầu bếp sẽ bưng ra đây.</p>
      )}

      <SectionTitle>
        Thực đơn hôm nay ({menu.length}/{max})
      </SectionTitle>
      <ul className="space-y-1.5">
        {RECIPE_LIST.map((r) => {
          const locked = r.unlockLevel > props.level;
          const on = menu.includes(r.id);
          return (
            <RecipeRow key={r.id} r={r} speed={1} inMenu={on} locked={locked} cooked={props.mastery[r.id] ?? 0}>
              {locked ? (
                <span className="text-xs font-bold text-stone-400">Cấp {r.unlockLevel}</span>
              ) : (
                <button type="button" className={on ? primary : soft} onClick={() => toggle(r.id)} disabled={!on && menu.length >= max}>
                  {on ? "Đang bán" : "Thêm"}
                </button>
              )}
            </RecipeRow>
          );
        })}
      </ul>
      {changed && (
        <div className="sticky bottom-0 mt-3 flex justify-end gap-2 bg-white pt-2">
          <button type="button" className={ghost} onClick={() => setMenu(props.menuIds)}>
            Hoàn tác
          </button>
          <button type="button" className={primary} disabled={props.busy || !menu.length} onClick={() => props.onSaveMenu(menu)}>
            Lưu thực đơn
          </button>
        </div>
      )}
    </Sheet>
  );
}

function RecipeRow(props: { r: RecipeDef; speed: number; inMenu: boolean; locked?: boolean; cooked: number; pantry?: Pantry; children: React.ReactNode }) {
  const { r, speed, inMenu, locked, cooked, pantry } = props;
  const lv = dishLevel(cooked);
  const next = dishNextIn(cooked);
  return (
    <li className={`flex items-center gap-2 rounded-2xl p-2 ring-1 ${locked ? "bg-stone-50 opacity-60 ring-stone-100" : inMenu ? "bg-rose-50 ring-rose-100" : "bg-white ring-stone-100"}`}>
      <DishIcon {...r} className="size-9 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-bold text-stone-800">
          <span className="truncate">{r.name}</span>
          {!locked && (
            <span className="shrink-0 rounded-full bg-violet-100 px-1.5 text-[10px] font-black text-violet-700">Cấp {lv}</span>
          )}
        </p>
        <p className="flex flex-wrap items-center gap-x-1.5 text-[11px] font-semibold text-stone-500">
          <span>{duration(r.cookSeconds * speed)}</span>·<span>{r.servings} suất</span>·
          <span className="inline-flex items-center gap-0.5">
            {fmt(sellPrice(r, cooked))}
            <CoinIcon className="size-3" />
            /suất
          </span>
          {!locked && <span className="text-violet-600">· {lv >= MAX_DISH_LEVEL ? "cấp tối đa" : `${next} mẻ nữa lên cấp`}</span>}
        </p>
        <p className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 text-[10.5px] font-bold">
          {Object.entries(r.ingredientsReq).map(([id, q]) => {
            const ing = INGREDIENTS[id];
            const have = pantry?.[id] ?? 0;
            const short = pantry && have < q;
            return (
              <span key={id} className={`inline-flex items-center gap-0.5 ${short ? "text-rose-600" : "text-stone-500"}`}>
                <IngDot color={ing?.color ?? "#ccc"} className="size-2.5" />
                {ing?.name ?? id} {pantry ? `${have}/${q}` : `×${q}`}
              </span>
            );
          })}
        </p>
      </div>
      {props.children}
    </li>
  );
}

/* ───────── Trang trí & Kho ───────── */

export interface Draft extends Owned {
  layout: PlacedItem[];
  inventory: InventoryItem[];
  selected: string | null;
  ghost: PlacedItem | null;
  dragging: string | null;
}

const KIND_LABEL: Record<FurnitureKind, string> = {
  door: "Cửa",
  stove: "Bếp",
  counter: "Quầy ra món",
  table: "Bàn",
  chair: "Ghế",
  trash: "Bồn rửa",
  rest: "Chỗ nghỉ nhân viên",
  stage: "Hoạt náo",
  decor: "Trang trí",
};

export function BuildPanel(props: {
  draft: Draft;
  prev: Owned;
  level: number;
  coins: number;
  errors: string[];
  busy: boolean;
  onBuy: (itemId: string) => void;
  onPlace: (uid: string) => void;
  onTheme: (kind: "floor" | "wall" | "both", id: string) => void;
  onRotate: () => void;
  onStore: () => void;
  onSell: () => void;
  onDeselect: () => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const [tab, setTab] = useState<"shop" | "inv" | "theme">("shop");
  const { draft } = props;
  const cost = layoutCost(props.prev, draft, props.level);
  const after = props.coins + cost.delta;
  const sel = draft.selected ? draft.layout.find((i) => i.uid === draft.selected) : null;
  const selDef = sel ? FURNITURE[sel.itemId] : null;
  const isNew = sel ? !props.prev.layout.some((i) => i.uid === sel.uid) && !props.prev.inventory.some((i) => i.uid === sel.uid) : false;
  const kinds = Object.keys(KIND_LABEL) as FurnitureKind[];

  return (
    <section className="absolute inset-x-0 bottom-0 z-30 flex max-h-[46dvh] flex-col rounded-t-3xl bg-white shadow-2xl ring-1 ring-amber-900/10 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:max-h-[calc(100dvh-7rem)] sm:w-[400px] sm:rounded-3xl">
      {sel && selDef ? (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-amber-100 px-3 py-2">
          <p className="min-w-0 flex-1 basis-full truncate text-sm font-black text-stone-800 sm:basis-auto">
            {selDef.name}
            <span className="block text-[11px] font-semibold text-stone-500">Kéo để di chuyển</span>
          </p>
          <button type="button" className={soft} onClick={props.onRotate}>
            <RotateIcon className="size-4" /> Xoay
          </button>
          {selDef.sellable && (
            <>
              <button type="button" className={soft} onClick={props.onStore}>
                <BoxIcon className="size-4" /> Cất kho
              </button>
              <button type="button" className={ghost} onClick={props.onSell}>
                {isNew ? "Huỷ mua" : <>Bán <Price n={Math.floor(selDef.price * SELL_RATE)} sign="+" /></>}
              </button>
            </>
          )}
          <button type="button" className={ghost} onClick={props.onDeselect}>
            Xong
          </button>
        </div>
      ) : (
        <div className="flex gap-1 border-b border-amber-100 px-3 py-2">
          {(
            [
              ["shop", "Cửa hàng"],
              ["inv", `Kho đồ (${draft.inventory.length})`],
              ["theme", "Chủ đề"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setTab(id)} className={`${btn} ${tab === id ? "bg-stone-800 text-white" : "bg-stone-100 text-stone-600"}`}>
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2">
        {!sel && tab === "shop" &&
          kinds
            .filter((k) => k !== "door")
            .map((k) => (
              <div key={k}>
                <SectionTitle>{KIND_LABEL[k]}</SectionTitle>
                <ul className="grid grid-cols-2 gap-2">
                  {FURNITURE_LIST.filter((f) => f.kind === k && f.buyable).map((f) => {
                    const locked = f.unlockLevel > props.level;
                    return (
                      <li key={f.id} className={`flex flex-col gap-1 rounded-2xl p-2 ring-1 ${locked ? "bg-stone-50 opacity-60 ring-stone-100" : "bg-amber-50 ring-amber-100"}`}>
                        <span className="flex items-center gap-2">
                          <span className="size-6 shrink-0 rounded-lg" style={{ background: `linear-gradient(135deg, ${f.colors.top}, ${f.colors.main})` }} />
                          <span className="min-w-0 text-xs font-black leading-tight text-stone-800">{f.name}</span>
                        </span>
                        <span className="text-[10px] font-semibold leading-snug text-stone-500">{f.description}</span>
                        {locked ? (
                          <span className="text-[11px] font-bold text-stone-400">Mở ở cấp {f.unlockLevel}</span>
                        ) : (
                          <button type="button" className={primary} onClick={() => props.onBuy(f.id)}>
                            Mua <Price n={f.price} />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
        {!sel && tab === "inv" &&
          (draft.inventory.length ? (
            <ul className="grid grid-cols-2 gap-2">
              {draft.inventory.map((i) => {
                const f = FURNITURE[i.itemId];
                if (!f) return null;
                return (
                  <li key={i.uid} className="flex items-center gap-2 rounded-2xl bg-amber-50 p-2 ring-1 ring-amber-100">
                    <span className="min-w-0 flex-1 text-xs font-black text-stone-800">{f.name}</span>
                    <button type="button" className={soft} onClick={() => props.onPlace(i.uid)}>
                      Đặt
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-4 text-center text-sm text-stone-500">Kho trống. Chọn một món trong quán rồi bấm “Cất kho”.</p>
          ))}
        {!sel && tab === "theme" && (
          <>
            <p className="mb-2 text-[11px] font-semibold text-stone-500">Mỗi bộ trả tiền một lần khi bắt đầu dùng; tường quyết định tiểu cảnh vỉa hè, sàn có thể phối bộ khác.</p>
            <ul className="space-y-2">
              {THEME_LIST.map((t) => {
                const locked = t.unlockLevel > props.level;
                const owned = props.prev.wallTheme === t.id || props.prev.floorTheme === t.id;
                const onWall = draft.wallTheme === t.id;
                const onFloor = draft.floorTheme === t.id;
                return (
                  <li key={t.id} className={`rounded-2xl p-2.5 ring-2 ${onWall || onFloor ? "bg-rose-50 ring-rose-300" : "bg-white ring-stone-100"} ${locked ? "opacity-60" : ""}`}>
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-12 shrink-0 grid-rows-2 overflow-hidden rounded-xl ring-1 ring-black/10" aria-hidden>
                        <span className="grid grid-cols-2">
                          <span style={{ background: t.wall.a }} />
                          <span style={{ background: t.wall.b }} />
                        </span>
                        <span className="grid grid-cols-2">
                          <span style={{ background: t.floor.a }} />
                          <span style={{ background: t.floor.b }} />
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-black text-stone-800">{t.name}</span>
                        <span className="block text-[11px] font-semibold leading-snug text-stone-500">{t.description}</span>
                        <span className="block text-[11px] font-bold text-stone-600">
                          {locked ? `Mở ở cấp ${t.unlockLevel}` : owned ? "Đã có" : t.price ? <Price n={t.price} /> : "Miễn phí"}
                        </span>
                      </span>
                    </div>
                    {!locked && (
                      <div className="mt-2 flex flex-wrap justify-end gap-1.5">
                        <button type="button" className={onWall && onFloor ? primary : soft} onClick={() => props.onTheme("both", t.id)}>
                          Cả bộ
                        </button>
                        <button type="button" className={onWall ? primary : ghost} onClick={() => props.onTheme("wall", t.id)}>
                          Tường
                        </button>
                        <button type="button" className={onFloor ? primary : ghost} onClick={() => props.onTheme("floor", t.id)}>
                          Sàn
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      <footer className="space-y-2 border-t border-amber-100 px-3 py-2 pb-[max(env(safe-area-inset-bottom),0.6rem)]">
        {props.errors.length > 0 && <p className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700">{props.errors[0]}</p>}
        {!cost.ok && <p className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700">{cost.errors[0]}</p>}
        <div className="flex items-center gap-2">
          <p className="flex-1 text-xs font-bold text-stone-600">
            {cost.delta === 0 ? (
              "Không tốn vàng"
            ) : (
              <>
                {cost.delta < 0 ? "Chi" : "Thu"} <Price n={Math.abs(cost.delta)} /> · còn{" "}
                <span className={after < 0 ? "text-rose-600" : ""}>
                  <Price n={after} />
                </span>
              </>
            )}
          </p>
          <button type="button" className={ghost} onClick={props.onCancel} disabled={props.busy}>
            Huỷ
          </button>
          <button type="button" className={primary} onClick={props.onSave} disabled={props.busy || after < 0 || !cost.ok || props.errors.length > 0}>
            Lưu quán
          </button>
        </div>
      </footer>
    </section>
  );
}

/* ───────── Nhân viên ───────── */

const ROLES: readonly StaffRole[] = ["CHEF", "WAITER", "CLEANER", "ENTERTAINER"];
const ROLE_HINT: Record<StaffRole, string> = {
  CHEF: "Bưng mẻ chín từ bếp ra quầy",
  WAITER: "Bưng món ra bàn; dọn đĩa khi không có tạp vụ",
  CLEANER: "Dọn đĩa bẩn để ghế đón khách mới",
  ENTERTAINER: "Đứng thảm hoặc trước cửa vẫy khách vào",
};
const HAT_LABEL: Record<HatStyle, string> = { none: "Không mũ", chef: "Mũ bếp", cap: "Lưỡi trai", bandana: "Khăn", beret: "Bê-rê", nonla: "Nón lá" };
const SHIRT_LABEL: Record<ShirtStyle, string> = { tee: "Áo thun", apron: "Tạp dề", vest: "Gi-lê", aodai: "Áo dài" };
const COLORS = ["#f43f5e", "#f97316", "#0ea5e9", "#22c55e", "#a855f7", "#eab308", "#14b8a6", "#1e293b"];

export function StaffPanel(props: {
  staff: StaffView[];
  level: number;
  coins: number;
  friends: PlayerView[] | null;
  busy: boolean;
  focus: string | null;
  onClose: () => void;
  onToggle: (id: string) => void;
  onFeed: (id: string) => void;
  onFire: (id: string) => void;
  onRole: (id: string, role: StaffRole) => void;
  onOutfit: (id: string, outfit: Outfit) => void;
  onHire: (role: StaffRole, friendUserId?: string) => void;
  onFindFriends: () => void;
}) {
  const max = levelDef(props.level).maxStaff;
  const full = props.staff.length >= max;
  const [edit, setEdit] = useState<string | null>(props.focus);
  const [friendRole, setFriendRole] = useState<StaffRole>("WAITER");
  const hired = new Set(props.staff.map((s) => s.friendUserId).filter(Boolean));
  const friends = (props.friends ?? []).filter((f) => !hired.has(f.userId));
  return (
    <Sheet title={`Nhân viên (${props.staff.length}/${max})`} onClose={props.onClose}>
      <ul className="space-y-2">
        {props.staff.map((s) => {
          const e = Math.round(s.energy);
          const open = edit === s.id;
          return (
            <li key={s.id} className={`rounded-2xl p-3 ring-1 ${props.focus === s.id ? "bg-rose-50 ring-rose-200" : "bg-amber-50 ring-amber-100"}`}>
              <div className="flex items-center gap-2">
                <span className="grid size-9 shrink-0 place-items-center rounded-full text-[11px] font-black text-white ring-2 ring-white" style={{ background: s.outfit.color }}>
                  {s.name.slice(0, 2)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black text-stone-800">
                    {s.name} <span className="font-semibold text-stone-500">· {STAFF_ROLE_LABEL[s.role]}</span>
                    {s.friend && <span className="ml-1 rounded-full bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-700">bạn chơi</span>}
                  </p>
                  <p className="text-[11px] font-semibold text-stone-500">
                    {s.status === "RESTING" ? "Đang nghỉ, hồi sức dần" : e <= 0 ? "Ngủ gật vì kiệt sức" : e < 20 ? "Mệt, sẽ tự vào WC / ghế nghỉ" : "Đang làm"} · năng lượng {e}
                  </p>
                </div>
              </div>
              <div className="mt-2">
                <EnergyBar value={e} />
              </div>
              <div className="mt-2 flex flex-wrap justify-end gap-1.5">
                <button type="button" className={ghost} onClick={() => setEdit(open ? null : s.id)}>
                  {open ? "Thu gọn" : "Vai & đồng phục"}
                </button>
                <button type="button" className={soft} disabled={props.busy} onClick={() => props.onToggle(s.id)}>
                  {s.status === "RESTING" ? "Cho làm tiếp" : "Cho nghỉ"}
                </button>
                <button type="button" className={primary} disabled={props.busy || props.coins < FEED_COST || e >= 100} onClick={() => props.onFeed(s.id)}>
                  Cho ăn <Price n={FEED_COST} sign="-" />
                </button>
              </div>
              {open && <StaffEditor s={s} busy={props.busy} canFire={props.staff.length > 1} onRole={props.onRole} onOutfit={props.onOutfit} onFire={props.onFire} />}
            </li>
          );
        })}
      </ul>
      <SectionTitle>Thuê thêm</SectionTitle>
      {full ? (
        <p className="text-sm text-stone-500">Đủ người cho cấp {props.level}. Lên cấp để thuê thêm.</p>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-2">
            {ROLES.map((r) => (
              <li key={r} className="flex flex-col gap-1 rounded-2xl bg-white p-2 ring-1 ring-stone-100">
                <span className="text-xs font-black text-stone-800">{STAFF_ROLE_LABEL[r]}</span>
                <span className="text-[10.5px] font-semibold leading-snug text-stone-500">{ROLE_HINT[r]}</span>
                <button type="button" className={soft} disabled={props.busy || props.coins < STAFF_HIRE_COST[r]} onClick={() => props.onHire(r)}>
                  Thuê <Price n={STAFF_HIRE_COST[r]} sign="-" />
                </button>
              </li>
            ))}
          </ul>
          <SectionTitle>Mời bạn bè về làm</SectionTitle>
          {props.friends === null ? (
            <p className="text-sm text-stone-500">Đang tải danh sách bạn…</p>
          ) : friends.length ? (
            <>
              <div className="mb-2 flex flex-wrap gap-1">
                {ROLES.map((r) => (
                  <button key={r} type="button" onClick={() => setFriendRole(r)} className={`${btn} ${friendRole === r ? "bg-stone-800 text-white" : "bg-stone-100 text-stone-600"}`}>
                    {STAFF_ROLE_LABEL[r]}
                  </button>
                ))}
              </div>
              <ul className="space-y-1.5">
                {friends.map((f) => (
                  <li key={f.userId} className="flex items-center gap-1.5 rounded-2xl bg-white p-2 ring-1 ring-stone-100">
                    <p className="min-w-0 flex-1 truncate text-sm font-bold text-stone-800">
                      {f.owner} <span className="font-semibold text-stone-500">· {f.name}</span>
                    </p>
                    <button type="button" className={soft} disabled={props.busy || props.coins < STAFF_HIRE_COST[friendRole]} onClick={() => props.onHire(friendRole, f.userId)}>
                      Mời <Price n={STAFF_HIRE_COST[friendRole]} sign="-" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-stone-500">
              Chưa có bạn để mời.{" "}
              <button type="button" className="font-bold text-rose-600 underline" onClick={props.onFindFriends}>
                Tìm bạn ở Hàng xóm
              </button>
            </p>
          )}
        </>
      )}
    </Sheet>
  );
}

function StaffEditor(props: {
  s: StaffView;
  busy: boolean;
  canFire: boolean;
  onRole: (id: string, role: StaffRole) => void;
  onOutfit: (id: string, outfit: Outfit) => void;
  onFire: (id: string) => void;
}) {
  const { s } = props;
  const [o, setO] = useState<Outfit>(s.outfit);
  const changed = o.hat !== s.outfit.hat || o.shirt !== s.outfit.shirt || o.color !== s.outfit.color;
  const chip = (on: boolean) => `${btn} ${on ? "bg-stone-800 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"}`;
  return (
    <div className="mt-3 space-y-2 rounded-2xl bg-white p-2.5 ring-1 ring-amber-100">
      <p className="text-[11px] font-black uppercase tracking-wider text-stone-500">Vai trò</p>
      <div className="flex flex-wrap gap-1">
        {ROLES.map((r) => (
          <button key={r} type="button" disabled={props.busy || r === s.role} className={chip(r === s.role)} onClick={() => props.onRole(s.id, r)}>
            {STAFF_ROLE_LABEL[r]}
          </button>
        ))}
      </div>
      <p className="text-[11px] font-black uppercase tracking-wider text-stone-500">Mũ</p>
      <div className="flex flex-wrap gap-1">
        {(Object.keys(HAT_LABEL) as HatStyle[]).map((h) => (
          <button key={h} type="button" className={chip(o.hat === h)} onClick={() => setO({ ...o, hat: h })}>
            {HAT_LABEL[h]}
          </button>
        ))}
      </div>
      <p className="text-[11px] font-black uppercase tracking-wider text-stone-500">Áo</p>
      <div className="flex flex-wrap gap-1">
        {(Object.keys(SHIRT_LABEL) as ShirtStyle[]).map((h) => (
          <button key={h} type="button" className={chip(o.shirt === h)} onClick={() => setO({ ...o, shirt: h })}>
            {SHIRT_LABEL[h]}
          </button>
        ))}
      </div>
      <p className="text-[11px] font-black uppercase tracking-wider text-stone-500">Màu</p>
      <div className="flex flex-wrap gap-1.5">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setO({ ...o, color: c })}
            className={`size-7 rounded-full ring-2 ${o.color === c ? "ring-stone-800" : "ring-white"}`}
            style={{ background: c }}
            aria-label={`Màu ${c}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap justify-end gap-1.5 pt-1">
        {props.canFire && (
          <button
            type="button"
            className={ghost}
            disabled={props.busy}
            onClick={() => {
              if (window.confirm(`Cho ${s.name} nghỉ việc?`)) props.onFire(s.id);
            }}
          >
            Cho nghỉ việc
          </button>
        )}
        <button type="button" className={primary} disabled={props.busy || !changed} onClick={() => props.onOutfit(s.id, o)}>
          Lưu đồng phục
        </button>
      </div>
    </div>
  );
}

/* ───────── Hộp thoại nhỏ ───────── */

export function GiftModal({ reward, onClose }: { reward: DailyReward; onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-stone-900/40 p-4" onClick={onClose}>
      <div className="w-full max-w-xs rounded-3xl bg-gradient-to-b from-rose-50 to-amber-50 p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-xs font-black uppercase tracking-widest text-rose-500">Hộp quà hôm nay</p>
        <div className="mx-auto mt-4 grid size-24 place-items-center rounded-full bg-white shadow-inner">
          <CoinIcon className="size-14" />
        </div>
        <p className="mt-4 text-3xl font-black text-stone-800">+{fmt(reward.coins)} vàng</p>
        <RewardIngredients list={reward.ingredients} />
        <button type="button" className={`${primary} mt-5 px-6 py-2 text-sm`} onClick={onClose}>
          Tuyệt!
        </button>
      </div>
    </div>
  );
}

export function RewardIngredients({ list }: { list: DailyReward["ingredients"] }) {
  if (!list.length) return null;
  return (
    <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
      {list.map((i) => (
        <li key={i.id} className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-black text-stone-700 ring-1 ring-amber-200">
          <IngDot color={INGREDIENTS[i.id]?.color ?? "#ccc"} />+{i.qty} {i.name}
          {INGREDIENTS[i.id]?.rarity === "rare" && <span className="text-[10px] font-black text-violet-600">hiếm</span>}
        </li>
      ))}
    </ul>
  );
}
