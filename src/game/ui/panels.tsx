"use client";

import { useEffect, useRef, useState } from "react";
import { EXTERIOR_ITEMS, EXTERIOR_SLOTS, EXTERIOR_SLOT_LABEL, FLOOR2_UNLOCK, FLOOR_TILE_LIST, exteriorSlotKey } from "../data/exterior";
import { FURNITURE, FURNITURE_LIST, QUALITY_LABEL, SELL_RATE, WORLD_COLLECTIONS } from "../data/furniture";
import { INGREDIENTS } from "../data/ingredients";
import { DISH_OF_DAY, MAX_PRESETS, STAFF_HIRE_COST, STAFF_ROLE_LABEL, levelDef, nextExpansion } from "../data/levels";
import { CUISINE_LABEL, recipeCategory, MAX_DISH_LEVEL, RECIPES, RECIPE_LIST, dishLevel, dishNextIn, sellPrice } from "../data/recipes";
import { THEME_LIST } from "../data/themes";
import type { CookSlotView, DailyReward, ExteriorSlot, ExteriorState, EyeStyle, FurnitureKind, HairStyle, HatStyle, InventoryItem, LayoutPreset, Outfit, PlacedItem, PlayerView, RecipeDef, ShirtStyle, StaffRole, StaffView } from "../data/types";
import { HAIRS, defaultHairStyle, staffBase } from "../engine/look";
import { exteriorCost, floorTilesCost, layoutCost, menuLimit, missingFor, type Owned, type Pantry } from "../engine/rules";
import { duration, fmt } from "./api";
import { btnBig, btnBuy, btnCoral, btnGo, btnPlain, card, cardHot, chip, pastel, sectionTitle } from "./cozy";
import { CoinIcon, DishIllustration, FurnitureIllustration, IngredientIllustration } from "./GameIcons";
import { EnergyBar, Modal, Sheet } from "./Hud";
import { ChibiPreview } from "./ChibiPreview";
import { BoxIcon, RotateIcon } from "./icons";

const primary = btnGo;
const soft = btnPlain;
const ghost = btnPlain;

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
  return <h3 className={sectionTitle}>{children}</h3>;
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
  onQueue: (stoveUid: string, recipeId: string) => void;
  onUnqueue: (stoveUid: string) => void;
  onCollect: (stoveUid: string) => void;
  onCollectAll?: () => void;
  onDiscard: (recipeId: string) => void;
  /** Món đặc biệt hôm nay (giá x1.8, EXP và độ thuần thục +50%) */
  dishOfDay: string | null;
}) {
  const [dishSearch, setDishSearch] = useState("");
  const [dishCuisine, setDishCuisine] = useState<string>("all");
  const filteredRecipes = RECIPE_LIST.filter((r) => {
    if (dishCuisine !== "all" && recipeCategory(r) !== dishCuisine) return false;
    if (dishSearch.trim() && !r.name.toLowerCase().includes(dishSearch.trim().toLowerCase())) return false;
    return true;
  });

  const [menu, setMenu] = useState(props.menuIds);
  const [open, setOpen] = useState<string | null>(props.focusStove);
  const max = menuLimit(props.level);
  const changed = menu.join() !== props.menuIds.join();
  const unlocked = filteredRecipes.filter((r) => r.unlockLevel <= props.level);
  const stoves = props.layout.filter((i) => FURNITURE[i.itemId]?.kind === "stove");
  const toggle = (id: string) => setMenu((m) => (m.includes(id) ? m.filter((x) => x !== id) : m.length >= max ? m : [...m, id]));
  const cookList = [...unlocked].sort((a, b) => Number(menu.includes(b.id)) - Number(menu.includes(a.id)));

  return (
    <Sheet title="Thực đơn & Bếp" onClose={props.onClose}>
      {props.dishOfDay && RECIPES[props.dishOfDay] && (
        <div className="mb-3 flex items-center gap-2.5 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-100 p-2.5">
          <span className="relative">
            <DishIllustration id={props.dishOfDay} className="size-12" />
            <CrownBadge className="absolute -right-2 -top-2 size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-black uppercase tracking-wider text-amber-700">Món đặc biệt hôm nay</span>
            <span className="block text-sm font-black text-stone-800">{RECIPES[props.dishOfDay].name}</span>
            <span className="block text-[11px] font-semibold text-stone-600">
              Giá x{DISH_OF_DAY.coins}, EXP và độ thuần thục +{Math.round((DISH_OF_DAY.exp - 1) * 100)}%
              {!menu.includes(props.dishOfDay) && props.level >= RECIPES[props.dishOfDay].unlockLevel ? " · chưa có trong thực đơn" : ""}
            </span>
          </span>
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <SectionTitle>Bếp ({stoves.length})</SectionTitle>
        {props.onCollectAll && stoves.some((s) => { const sl = props.slots.find((x) => x.stoveUid === s.uid); return sl && (sl.status === "READY" || sl.finishAt <= props.now); }) && (
          <button type="button" className={primary} disabled={props.busy} onClick={props.onCollectAll}>
            Bưng hết ra quầy
          </button>
        )}
      </div>
      <ul className="space-y-2">
        {stoves.map((s, i) => {
          const def = FURNITURE[s.itemId]!;
          const slot = props.slots.find((x) => x.stoveUid === s.uid);
          const r = slot ? RECIPES[slot.recipeId] : undefined;
          const ready = slot && (slot.status === "READY" || slot.finishAt <= props.now);
          return (
            <li key={s.uid} className={`${slot ? cardHot : card} p-3`}>
              <div className="flex items-center gap-2">
                <p className="flex-1 text-sm font-black text-stone-800">
                  Bếp {i + 1} <span className="font-semibold text-stone-500">· {def.name}</span>
                </p>
                {(!slot || !slot.queuedRecipeId) && (
                  <button type="button" className={soft} onClick={() => setOpen(open === s.uid ? null : s.uid)}>
                    {open === s.uid ? "Đóng" : slot ? "Xếp hàng nấu tiếp" : "Chọn món nấu"}
                  </button>
                )}
              </div>
              {slot && r && (
                <div className="mt-2 flex items-center gap-3">
                  <DishIllustration id={r.id} className="gm-float size-14 drop-shadow-[0_3px_2px_rgba(63,46,33,.25)]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-stone-800">{r.name}</p>
                    {ready ? (
                      <p className="text-xs font-bold text-emerald-600">Đã chín · đầu bếp sẽ bưng ra quầy</p>
                    ) : (
                      <>
                        <span className="mt-1 block h-2.5 overflow-hidden rounded-full border border-[#3f2e21]/25 bg-stone-200">
                          <span className="block h-full rounded-full bg-gradient-to-b from-amber-300 to-orange-500" style={{ width: `${Math.min(100, ((props.now - slot.startedAt) / Math.max(1, slot.finishAt - slot.startedAt)) * 100)}%` }} />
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
              {slot?.queuedRecipeId && RECIPES[slot.queuedRecipeId] && (
                <div className="mt-2 flex items-center gap-2 rounded-xl bg-teal-50 px-2 py-1.5 ring-1 ring-teal-200">
                  <DishIllustration id={slot.queuedRecipeId} className="size-8" />
                  <p className="min-w-0 flex-1 text-xs font-bold text-teal-900">
                    Nấu tiếp: {RECIPES[slot.queuedRecipeId].name}
                    <span className="block text-[11px] font-semibold text-teal-700">Tự bắt đầu khi mẻ này được bưng ra quầy</span>
                  </p>
                  <button type="button" className={ghost} disabled={props.busy} onClick={() => props.onUnqueue(s.uid)}>
                    Huỷ
                  </button>
                </div>
              )}
              {(!slot || !slot.queuedRecipeId) && open === s.uid && (
                <ul className="mt-2 grid grid-cols-2 gap-2">
                  {cookList.map((rc) => {
                    const missing = missingFor(props.pantry, rc.ingredientsReq);
                    return (
                      <RecipeRow key={rc.id} r={rc} speed={def.cookSpeed ?? 1} inMenu={menu.includes(rc.id)} special={rc.id === props.dishOfDay} cooked={props.mastery[rc.id] ?? 0} pantry={props.pantry}>
                        {missing.length ? (
                          <button type="button" className={`${btnBuy} ${btnBig}`} onClick={props.onGoPantry}>
                            Thiếu đồ
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={`${btnGo} ${btnBig}`}
                            disabled={props.busy || props.coins < rc.costCoins}
                            onClick={() => {
                              if (slot) props.onQueue(s.uid, rc.id);
                              else props.onCook(s.uid, rc.id);
                              setOpen(null);
                            }}
                          >
                            {slot ? "Xếp hàng" : "Nấu"} <Price n={rc.costCoins} sign="-" />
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
              <li key={p.recipeId} className={`${card} flex items-center gap-2 p-2`}>
                <DishIllustration id={r.id} className="size-11" />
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

      <div className="space-y-1.5 rounded-2xl border border-[#e7d5c0] bg-amber-50/80 p-2">
        <div className="flex items-center gap-1.5">
          <input
            value={dishSearch}
            onChange={(e) => setDishSearch(e.target.value)}
            placeholder="Tìm trong 108 món Á - Âu (phở, sushi, pizza...)"
            className="min-w-0 flex-1 rounded-xl border border-[#e7d5c0] bg-white px-2.5 py-1.5 text-xs font-bold text-stone-800 outline-none focus:border-amber-400"
          />
          <span className="shrink-0 rounded-full bg-white px-2 py-1 text-[11px] font-black text-amber-900 ring-1 ring-[#e7d5c0]">
            {filteredRecipes.length} món
          </span>
        </div>
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setDishCuisine("all")}
            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black transition-all ${dishCuisine === "all" ? "bg-amber-500 text-white shadow-sm" : "bg-white text-stone-700 ring-1 ring-[#e7d5c0]"}`}
          >
            Tất cả
          </button>
          {(Object.entries(CUISINE_LABEL) as [string, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setDishCuisine(id)}
              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black transition-all ${dishCuisine === id ? "bg-amber-500 text-white shadow-sm" : "bg-white text-stone-700 ring-1 ring-[#e7d5c0]"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-2">
        {filteredRecipes.map((r) => {
          const locked = r.unlockLevel > props.level;
          const on = menu.includes(r.id);
          return (
            <RecipeRow key={r.id} r={r} speed={1} inMenu={on} locked={locked} special={r.id === props.dishOfDay} cooked={props.mastery[r.id] ?? 0}>
              {locked ? (
                <span className="block rounded-xl bg-stone-200 py-2 text-center text-xs font-black text-stone-500">Mở ở cấp {r.unlockLevel}</span>
              ) : (
                <button type="button" className={`${on ? btnCoral : btnPlain} ${btnBig}`} onClick={() => toggle(r.id)} disabled={!on && menu.length >= max}>
                  {on ? "Bỏ khỏi menu" : "Thêm vào menu"}
                </button>
              )}
            </RecipeRow>
          );
        })}
      </ul>
      {changed && (
        <div className="sticky bottom-0 -mx-3.5 mt-3 flex justify-end gap-2 border-t border-[#e7d5c0] bg-[#fffbf5] px-3.5 py-2">
          <button type="button" className={ghost} onClick={() => setMenu(props.menuIds)}>
            Hoàn tác
          </button>
          <button type="button" className={`${btnGo} ${btnBig}`} disabled={props.busy || !menu.length} onClick={() => props.onSaveMenu(menu)}>
            Lưu thực đơn
          </button>
        </div>
      )}
    </Sheet>
  );
}

/** Thẻ sưu tầm của món: nửa trên minh họa trên nền phấn + cấp món, nửa dưới nguyên liệu, giá và nút lớn */
function RecipeRow(props: { r: RecipeDef; speed: number; inMenu: boolean; locked?: boolean; special?: boolean; cooked: number; pantry?: Pantry; children: React.ReactNode }) {
  const { r, speed, inMenu, locked, cooked, pantry, special } = props;
  const lv = dishLevel(cooked);
  const next = dishNextIn(cooked);
  return (
    <li
      className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border-2 bg-[#fffbf5] ${locked ? "border-stone-200 opacity-60 grayscale" : inMenu ? "border-[#f9a8d4] shadow-[0_3px_0_#fbcfe8]" : "border-[#e7d5c0] shadow-[0_3px_0_#e7d5c0]"}`}
    >
      <div className="relative grid h-24 place-items-center border-b border-[#e7d5c0]" style={pastel(r.color)}>
        <DishIllustration id={r.id} className="size-[5.2rem] drop-shadow-[0_3px_2px_rgba(63,46,33,.25)]" label={r.name} />
        {!locked && (
          <span className="absolute left-1.5 top-1.5 rounded-md border-b-2 border-violet-800 bg-gradient-to-b from-violet-400 to-violet-600 px-1.5 text-[10px] font-black leading-4 text-white">
            Lv.{lv}
          </span>
        )}
        <span className="absolute right-1.5 top-1.5 rounded-full bg-stone-900/70 px-1.5 text-[10px] font-bold leading-4 text-white">{duration(r.cookSeconds * speed)}</span>
        {inMenu && !locked && <span className="absolute bottom-1.5 left-1.5 rounded-full bg-rose-500 px-1.5 text-[9.5px] font-black leading-4 text-white">Đang bán</span>}
        {special && !locked && (
          <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-full border-b-2 border-amber-700 bg-gradient-to-b from-yellow-300 to-amber-400 py-px pl-0.5 pr-1.5 text-[9.5px] font-black leading-4 text-amber-950">
            <CrownBadge className="size-3.5" />
            Món đặc biệt x{DISH_OF_DAY.coins}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2">
        <p className="text-[13px] font-black leading-tight text-stone-800">{r.name}</p>
        <p className="flex flex-wrap items-center gap-x-1 text-[11px] font-bold text-stone-600">
          <span className="inline-flex items-center gap-0.5 text-amber-700">
            {fmt(Math.round(sellPrice(r, cooked) * (special ? DISH_OF_DAY.coins : 1)))}
            <CoinIcon className="size-3.5" />
          </span>
          /suất · {r.servings} suất
        </p>
        <ul className="flex flex-wrap gap-1">
          {Object.entries(r.ingredientsReq).map(([id, q]) => {
            const ing = INGREDIENTS[id];
            const have = pantry?.[id] ?? 0;
            const short = pantry && have < q;
            return (
              <li
                key={id}
                title={ing?.name ?? id}
                className={`inline-flex items-center gap-0.5 rounded-full py-px pl-px pr-1.5 text-[10px] font-black ring-1 ${short ? "bg-rose-50 text-rose-600 ring-rose-200" : "bg-white text-stone-600 ring-[#e7d5c0]"}`}
              >
                <IngredientIllustration id={id} className="size-[1.15rem]" />
                <span className="max-w-[4.5rem] truncate">{ing?.name ?? id}</span>
                {pantry ? `${have}/${q}` : `×${q}`}
              </li>
            );
          })}
        </ul>
        {!locked && <p className="text-[10px] font-bold text-violet-600">{lv >= MAX_DISH_LEVEL ? "Cấp tối đa" : `${next} mẻ nữa lên Lv.${lv + 1}`}</p>}
        <div className="mt-auto pt-1 [&>*]:w-full">{props.children}</div>
      </div>
    </li>
  );
}

/** Vương miện vàng nhỏ (món đặc biệt) */
function CrownBadge({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 20" className={className} aria-hidden>
      <path d="M2 17 L1 5 L7 10 L12 2 L17 10 L23 5 L22 17 Z" fill="#facc15" stroke="#a16207" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="12" cy="12.5" r="2" fill="#e11d48" />
    </svg>
  );
}

/* ───────── Trang trí & Kho ───────── */

export interface Draft extends Owned {
  layout: PlacedItem[];
  layoutFloor2: PlacedItem[];
  inventory: InventoryItem[];
  floorTiles: Record<string, string>;
  floorTilesFloor2: Record<string, string>;
  exterior: ExteriorState;
  activeFloor: 1 | 2;
  paintTileId: string | null;
  selected: string | null;
  ghost: PlacedItem | null;
  dragging: string | null;
}

export type PrevFull = Owned & {
  layoutFloor2: PlacedItem[];
  floorTiles: Record<string, string>;
  floorTilesFloor2: Record<string, string>;
  exterior: ExteriorState;
};

const KIND_LABEL: Record<FurnitureKind, string> = {
  door: "Cửa",
  stove: "Bếp",
  counter: "Quầy ra món",
  table: "Bàn",
  chair: "Ghế",
  trash: "Bồn rửa",
  rest: "Chỗ nghỉ nhân viên",
  stage: "Hoạt náo",
  decor: "Trang trí & Chia khu",
};

function buffs(f: (typeof FURNITURE_LIST)[number]) {
  const out: string[] = [];
  if (f.decorBonus) out.push(`+${f.decorBonus} Điểm đẹp`);
  if (f.patienceBonus) out.push(`+${f.patienceBonus}s Kiên nhẫn`);
  if (f.restEnergy) out.push(`+${f.restEnergy} Hồi sức`);
  if (f.cookSpeed && f.cookSpeed < 1) out.push(`Nấu nhanh ${Math.round((1 - f.cookSpeed) * 100)}%`);
  if (f.capacity && f.capacity > 1) out.push(`Bày ${f.capacity} món`);
  return out;
}

const TIER_BADGE: Record<string, string> = {
  common: "bg-stone-100 text-stone-600",
  fine: "bg-emerald-100 text-emerald-800",
  luxury: "bg-amber-100 text-amber-900",
  royal: "bg-purple-100 text-purple-900",
};

const SHOP_GROUPS = [
  ["all", "Tất cả"],
  ["kitchen", "Bếp & Quầy"],
  ["seating", "Bàn & Ghế"],
  ["decor", "Trang trí"],
  ["fun", "Giải trí & Nghỉ"],
] as const;

export function BuildPanel(props: {
  draft: Draft;
  prev: PrevFull;
  level: number;
  coins: number;
  gems: number;
  floors: number;
  errors: string[];
  busy: boolean;
  onBuy: (itemId: string) => void;
  onPlace: (uid: string) => void;
  onTheme: (kind: "floor" | "wall" | "both", id: string) => void;
  onExterior: (slot: ExteriorSlot, id: string) => void;
  onPaintMode: (tileId: string | null) => void;
  onSwitchFloor: (f: 1 | 2) => void;
  onUnlockFloor2: () => void;
  onDeselect: () => void;
  onSave: () => void;
  onCancel: () => void;
  gridSize: number;
  presets: LayoutPreset[];
  friendCount: number | null;
  onStoreAll: () => void;
  onApplyPreset: (slot: number) => void;
  onSavePreset: (slot: number, name: string) => void;
  onDeletePreset: (slot: number) => void;
  onExpand: () => void;
}) {
  const [tab, setTab] = useState<"shop" | "exterior" | "tiles" | "inv" | "theme" | "plan">("shop");
  const [extSlot, setExtSlot] = useState<ExteriorSlot>("roof");
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  const [colFilter, setColFilter] = useState<string>("all");
  const [groupFilter, setGroupFilter] = useState<(typeof SHOP_GROUPS)[number][0]>("all");
  const [currFilter, setCurrFilter] = useState<"all" | "coins" | "gems">("all");
  const [pageSize, setPageSize] = useState(32);
  const { draft } = props;

  const itemCost = layoutCost(
    { layout: [...props.prev.layout, ...props.prev.layoutFloor2], inventory: props.prev.inventory, wallTheme: props.prev.wallTheme, floorTheme: props.prev.floorTheme },
    { layout: [...draft.layout, ...draft.layoutFloor2], inventory: draft.inventory, wallTheme: draft.wallTheme, floorTheme: draft.floorTheme },
    props.level,
  );
  const tCost1 = floorTilesCost(props.prev.floorTiles, draft.floorTiles, props.level, props.gridSize);
  const tCost2 = props.floors >= 2 ? floorTilesCost(props.prev.floorTilesFloor2, draft.floorTilesFloor2, props.level, props.gridSize) : { ok: true, errors: [], cost: 0 };
  const extCost = exteriorCost(props.prev.exterior, draft.exterior, props.level);
  const totalDelta = itemCost.delta - tCost1.cost - tCost2.cost - extCost.cost;
  const totalDeltaGems = itemCost.deltaGems ?? 0;
  const costOk = itemCost.ok && tCost1.ok && tCost2.ok && extCost.ok;
  const firstCostErr = itemCost.errors[0] ?? tCost1.errors[0] ?? tCost2.errors[0] ?? extCost.errors[0];
  const after = props.coins + totalDelta;
  const afterGems = props.gems + totalDeltaGems;

  const activeLayout = draft.activeFloor === 2 ? draft.layoutFloor2 : draft.layout;
  const sel = draft.selected ? activeLayout.find((i) => i.uid === draft.selected) : null;
  const selDef = sel ? FURNITURE[sel.itemId] : null;

  const switchTab = (next: typeof tab) => {
    setTab(next);
    setCollapsed(false);
    if (next !== "tiles" && draft.paintTileId !== null) props.onPaintMode(null);
  };

  const q = search.trim().toLowerCase();
  const filteredShop = FURNITURE_LIST.filter((f) => {
    if (!f.buyable || f.kind === "door") return false;
    if (draft.activeFloor === 2 && (f.kind === "stove" || f.kind === "counter" || f.kind === "trash")) return false;
    if (colFilter === "base" && f.collection) return false;
    if (colFilter !== "all" && colFilter !== "base" && f.collection !== colFilter) return false;
    if (groupFilter === "kitchen" && f.kind !== "stove" && f.kind !== "counter" && f.kind !== "trash") return false;
    if (groupFilter === "seating" && f.kind !== "table" && f.kind !== "chair") return false;
    if (groupFilter === "decor" && f.kind !== "decor") return false;
    if (groupFilter === "fun" && f.kind !== "stage" && f.kind !== "rest") return false;
    const isGem = !!(f.gemPrice && f.gemPrice > 0);
    if (currFilter === "gems" && !isGem) return false;
    if (currFilter === "coins" && isGem) return false;
    if (q && !f.name.toLowerCase().includes(q) && !f.description.toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <section
      className={`gm-sheet absolute inset-x-0 bottom-0 z-30 flex flex-col rounded-t-3xl border-x border-t-[3px] border-[#e7d5c0] bg-[#fffbf5] shadow-[0_-10px_30px_rgba(63,46,33,.25)] sm:inset-x-auto sm:bottom-4 sm:right-4 sm:w-[440px] sm:rounded-3xl sm:border-[3px] ${
        collapsed ? "max-h-fit" : "max-h-[52dvh] sm:max-h-[calc(100dvh-7rem)]"
      }`}
    >
      <div className="flex items-center justify-between gap-2 rounded-t-[1.3rem] border-b border-[#e7d5c0] bg-amber-50/90 px-3 py-1.5">
        <div className="flex items-center gap-1.5">
          {props.floors >= 2 ? (
            <>
              <span className="text-[11px] font-black text-amber-900">Sửa:</span>
              {([1, 2] as const).map((fl) => (
                <button key={fl} type="button" onClick={() => props.onSwitchFloor(fl)} className={chip(draft.activeFloor === fl)}>
                  Tầng {fl}
                </button>
              ))}
            </>
          ) : (
            <span className="text-[11px] font-black text-amber-900">Chế độ Trang trí</span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-black text-amber-900 ring-1 ring-[#e7d5c0]"
        >
          {collapsed ? "▲ Mở bảng" : "▼ Thu gọn"}
        </button>
      </div>

      {sel && selDef ? (
        <div className="gm-wood-light flex flex-wrap items-center gap-1.5 border-b-2 border-[#e7d5c0] px-3 py-2">
          <FurnitureIllustration def={selDef} className="size-10" />
          <p className="min-w-0 flex-1 truncate text-sm font-black text-stone-800">
            {selDef.name}
            <span className="block text-[11px] font-semibold text-stone-500">Kéo để di chuyển · Xoay, cất kho, bán ở thanh nổi</span>
          </p>
          <button type="button" className={ghost} onClick={props.onDeselect}>
            Xong
          </button>
        </div>
      ) : (
        <div className="gm-wood-light flex gap-1 overflow-x-auto border-b-2 border-[#e7d5c0] px-2.5 py-2">
          {(
            [
              ["shop", `Nội thất (${filteredShop.length})`],
              ["exterior", "Mặt tiền"],
              ["tiles", "Lát sàn"],
              ["inv", `Kho (${draft.inventory.length})`],
              ["theme", "Chủ đề"],
              ["plan", "Tầng & Bố cục"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" onClick={() => switchTab(id)} className={`${chip(tab === id)} shrink-0`}>
              {label}
            </button>
          ))}
        </div>
      )}

      {!collapsed && (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2">
          {!sel && tab === "shop" && (
            <div className="space-y-2">
              <div className="sticky top-0 z-10 -mx-3 space-y-1.5 border-b border-[#e7d5c0] bg-[#fffbf5]/95 px-3 pb-2 pt-0.5 backdrop-blur">
                <div className="flex items-center gap-1.5">
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPageSize(32);
                    }}
                    placeholder="Tìm nội thất, phong cách (Nhật, VIP, bếp...)"
                    className="min-w-0 flex-1 rounded-xl border border-[#e7d5c0] bg-white px-2.5 py-1.5 text-xs font-bold text-stone-800 outline-none focus:border-amber-400"
                  />
                  <select
                    value={currFilter}
                    onChange={(e) => {
                      setCurrFilter(e.target.value as "all" | "coins" | "gems");
                      setPageSize(32);
                    }}
                    className="rounded-xl border border-[#e7d5c0] bg-white px-2 py-1.5 text-xs font-black text-stone-700 outline-none"
                  >
                    <option value="all">Vàng & 💎</option>
                    <option value="coins">Chỉ Vàng</option>
                    <option value="gems">Chỉ 💎</option>
                  </select>
                </div>
                <div className="flex gap-1 overflow-x-auto pb-0.5">
                  {SHOP_GROUPS.map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setGroupFilter(id);
                        setPageSize(32);
                      }}
                      className={`${chip(groupFilter === id)} shrink-0`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setColFilter("all");
                      setPageSize(32);
                    }}
                    className={`${chip(colFilter === "all")} shrink-0`}
                  >
                    Mọi vùng
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setColFilter("base");
                      setPageSize(32);
                    }}
                    className={`${chip(colFilter === "base")} shrink-0`}
                  >
                    Cơ bản
                  </button>
                  {WORLD_COLLECTIONS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setColFilter(c.id);
                        setPageSize(32);
                      }}
                      className={`${chip(colFilter === c.id)} shrink-0`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              {filteredShop.length === 0 ? (
                <p className="py-6 text-center text-xs font-bold text-stone-500">Không tìm thấy món phù hợp bộ lọc hiện tại.</p>
              ) : (
                <>
                  <ul className="grid grid-cols-2 gap-2">
                    {filteredShop.slice(0, pageSize).map((f) => {
                      const locked = f.unlockLevel > props.level;
                      const isGem = !!(f.gemPrice && f.gemPrice > 0);
                      return (
                        <li key={f.id} className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border-2 ${isGem ? "border-sky-300 shadow-[0_3px_0_#7dd3fc]" : "border-[#e7d5c0] shadow-[0_3px_0_#e7d5c0]"} bg-[#fffbf5] ${locked ? "opacity-60 grayscale" : ""}`}>
                          <div className="relative grid h-22 place-items-center border-b border-[#e7d5c0]" style={pastel(f.colors.main)}>
                            <FurnitureIllustration def={f} className="size-18" />
                            {f.tier && (
                              <span className={`absolute left-1.5 top-1 rounded-full px-1.5 py-0.5 text-[9px] font-black ${TIER_BADGE[f.tier] ?? ""}`}>
                                {QUALITY_LABEL[f.tier]}
                              </span>
                            )}
                            {buffs(f).length > 0 && (
                              <span className="absolute inset-x-1 bottom-1 flex flex-wrap justify-center gap-0.5">
                                {buffs(f).map((b) => (
                                  <span key={b} className="rounded-full bg-white/95 px-1.5 text-[9px] font-black leading-4 text-emerald-700 ring-1 ring-emerald-200">
                                    {b}
                                  </span>
                                ))}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-1 flex-col gap-1 p-2">
                            <span className="text-xs font-black leading-tight text-stone-800">{f.name}</span>
                            <span className="text-[10px] font-semibold leading-snug text-stone-500">{f.description}</span>
                            <div className="mt-auto pt-1 [&>*]:w-full">
                              {locked ? (
                                <span className="block rounded-xl bg-stone-200 py-1.5 text-center text-[11px] font-black text-stone-500">Mở ở cấp {f.unlockLevel}</span>
                              ) : isGem ? (
                                <button
                                  type="button"
                                  className="inline-flex items-center justify-center gap-1 rounded-xl border-b-[3px] border-sky-700 bg-gradient-to-b from-sky-400 to-sky-600 px-3 py-1.5 text-xs font-black text-white shadow-sm active:translate-y-[2px] active:border-b-0"
                                  onClick={() => props.onBuy(f.id)}
                                >
                                  Mua 💎 {f.gemPrice}
                                </button>
                              ) : (
                                <button type="button" className={`${btnBuy} ${btnBig}`} onClick={() => props.onBuy(f.id)}>
                                  Mua <Price n={f.price} />
                                </button>
                              )}
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  {filteredShop.length > pageSize && (
                    <div className="pt-2 text-center">
                      <button type="button" className={soft} onClick={() => setPageSize((n) => n + 32)}>
                        Xem thêm ({filteredShop.length - pageSize} món nữa)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {!sel && tab === "exterior" && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1">
                {EXTERIOR_SLOTS.map((s) => (
                  <button key={s} type="button" onClick={() => setExtSlot(s)} className={chip(extSlot === s)}>
                    {EXTERIOR_SLOT_LABEL[s]}
                  </button>
                ))}
              </div>
              <ul className="space-y-2">
                {Object.values(EXTERIOR_ITEMS)
                  .filter((x) => x.slot === extSlot)
                  .map((x) => {
                    const locked = x.unlockLevel > props.level;
                    const equipped = draft.exterior[exteriorSlotKey(extSlot)] === x.id;
                    const owned = props.prev.exterior.owned.includes(x.id);
                    return (
                      <li key={x.id} className={`${equipped ? cardHot : card} flex items-center gap-2.5 p-2.5 ${locked ? "opacity-60" : ""}`}>
                        <span className="grid size-12 shrink-0 grid-cols-3 overflow-hidden rounded-xl ring-1 ring-black/15" aria-hidden>
                          <span style={{ background: x.colors.main }} />
                          <span style={{ background: x.colors.top }} />
                          <span style={{ background: x.colors.accent }} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-black text-stone-800">{x.name}</p>
                          <p className="text-[11px] font-semibold text-stone-500">{x.description}</p>
                          <p className="mt-0.5 text-[11px] font-bold text-emerald-700">
                            +{x.decorBonus} Điểm đẹp · {locked ? `Mở ở cấp ${x.unlockLevel}` : owned ? "Đã sở hữu" : <Price n={x.price} />}
                          </p>
                        </div>
                        {!locked && (
                          <button type="button" className={equipped ? primary : btnBuy} onClick={() => props.onExterior(extSlot, x.id)}>
                            {equipped ? "Đang lắp" : owned ? "Lắp" : "Chọn mua"}
                          </button>
                        )}
                      </li>
                    );
                  })}
              </ul>
            </div>
          )}

          {!sel && tab === "tiles" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-50 px-2.5 py-2 text-xs font-bold text-amber-900">
                <span>{draft.paintTileId !== null ? "Chạm hoặc kéo trên sàn quán để lát gạch từng ô!" : "Chọn mẫu gạch bên dưới rồi chạm lên từng ô sàn."}</span>
                {draft.paintTileId !== null && (
                  <button type="button" className={ghost} onClick={() => props.onPaintMode(null)}>
                    Tắt cọ
                  </button>
                )}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  className={draft.paintTileId === "" ? btnCoral : soft}
                  onClick={() => props.onPaintMode(draft.paintTileId === "" ? null : "")}
                >
                  {draft.paintTileId === "" ? "Đang tẩy gạch (chạm ô để xóa)" : "Tẩy về gạch mặc định"}
                </button>
              </div>
              <ul className="grid grid-cols-2 gap-2">
                {FLOOR_TILE_LIST.map((t) => {
                  const locked = t.unlockLevel > props.level;
                  const active = draft.paintTileId === t.id;
                  return (
                    <li key={t.id} className={`${active ? cardHot : card} flex flex-col gap-1.5 p-2 ${locked ? "opacity-60" : ""}`}>
                      <div className="flex items-center gap-2">
                        <span className="grid size-9 shrink-0 grid-cols-2 overflow-hidden rounded-lg ring-1 ring-black/15">
                          <span style={{ background: t.colors.a }} />
                          <span style={{ background: t.colors.b }} />
                          <span style={{ background: t.colors.b }} />
                          <span style={{ background: t.colors.a }} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-black text-stone-800">{t.name}</p>
                          <p className="text-[10.5px] font-bold text-amber-700">{locked ? `Cấp ${t.unlockLevel}` : <><Price n={t.price} />/ô</>}</p>
                        </div>
                      </div>
                      <p className="text-[10px] font-semibold leading-snug text-stone-500">{t.description}</p>
                      {!locked && (
                        <button type="button" className={`${active ? primary : btnBuy} mt-auto w-full`} onClick={() => props.onPaintMode(active ? null : t.id)}>
                          {active ? "Đang lát..." : "Chọn cọ lát"}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {!sel && tab === "inv" &&
            (draft.inventory.length ? (
              <ul className="grid grid-cols-2 gap-2">
                {draft.inventory.map((i) => {
                  const f = FURNITURE[i.itemId];
                  if (!f) return null;
                  return (
                    <li key={i.uid} className={`${f.exclusive ? "rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-amber-50 to-yellow-50 shadow-[0_2px_0_#fcd34d]" : card} flex items-center gap-2 p-2`}>
                      <FurnitureIllustration def={f} className="size-10" />
                      <span className="min-w-0 flex-1 text-xs font-black text-stone-800">
                        {f.name}
                        {f.exclusive && <span className="block text-[10px] font-black text-amber-700">Độc quyền thành tựu</span>}
                      </span>
                      <button type="button" className={btnGo} onClick={() => props.onPlace(i.uid)}>
                        Đặt
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="py-4 text-center text-sm text-stone-500">Kho trống. Chọn một món trong quán rồi bấm “Cất kho”.</p>
            ))}

          {!sel && tab === "plan" && (
            <LayoutTools
              unsaved={
                JSON.stringify(draft.layout) !== JSON.stringify(props.prev.layout) ||
                JSON.stringify(draft.layoutFloor2) !== JSON.stringify(props.prev.layoutFloor2) ||
                draft.wallTheme !== props.prev.wallTheme ||
                draft.floorTheme !== props.prev.floorTheme
              }
              level={props.level}
              coins={props.coins}
              floors={props.floors}
              onUnlockFloor2={props.onUnlockFloor2}
              gridSize={props.gridSize}
              presets={props.presets}
              friendCount={props.friendCount}
              busy={props.busy}
              onStoreAll={props.onStoreAll}
              onApply={props.onApplyPreset}
              onSave={props.onSavePreset}
              onDelete={props.onDeletePreset}
              onExpand={props.onExpand}
            />
          )}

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
                    <li key={t.id} className={`${onWall || onFloor ? cardHot : card} p-2.5 ${locked ? "opacity-60" : ""}`}>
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
      )}

      <footer className="space-y-1.5 border-t-2 border-[#e7d5c0] px-3 py-2 pb-[max(env(safe-area-inset-bottom),0.55rem)]">
        {props.errors.length > 0 && <p className="rounded-xl bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">{props.errors[0]}</p>}
        {!costOk && firstCostErr && <p className="rounded-xl bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">{firstCostErr}</p>}
        {afterGems < 0 && <p className="rounded-xl bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">Không đủ Kim Cương (cần {-totalDeltaGems} 💎, đang có {props.gems} 💎).</p>}
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1 text-xs font-bold text-stone-600">
            <div>
              {totalDelta === 0 && totalDeltaGems === 0 ? (
                "Không tốn phí"
              ) : (
                <>
                  {totalDelta !== 0 && (
                    <>
                      {totalDelta < 0 ? "Chi" : "Thu"} <Price n={Math.abs(totalDelta)} />
                    </>
                  )}
                  {totalDeltaGems < 0 && (
                    <span className={`ml-1.5 font-black ${afterGems < 0 ? "text-rose-600" : "text-sky-700"}`}>
                      −{Math.abs(totalDeltaGems)} 💎
                    </span>
                  )}
                </>
              )}
            </div>
            <div className="text-[10.5px] text-stone-500">
              Còn <span className={after < 0 ? "text-rose-600" : ""}><Price n={after} /></span> · <span className={afterGems < 0 ? "text-rose-600" : "text-sky-700"}>💎 {afterGems}</span>
            </div>
          </div>
          <button type="button" className={ghost} onClick={props.onCancel} disabled={props.busy}>
            Huỷ
          </button>
          <button type="button" className={`${btnGo} ${btnBig}`} onClick={props.onSave} disabled={props.busy || after < 0 || afterGems < 0 || !costOk || props.errors.length > 0}>
            Lưu quán
          </button>
        </div>
      </footer>
    </section>
  );
}

function LayoutTools(props: {
  unsaved: boolean;
  level: number;
  coins: number;
  floors: number;
  onUnlockFloor2: () => void;
  gridSize: number;
  presets: LayoutPreset[];
  friendCount: number | null;
  busy: boolean;
  onStoreAll: () => void;
  onApply: (slot: number) => void;
  onSave: (slot: number, name: string) => void;
  onDelete: (slot: number) => void;
  onExpand: () => void;
}) {
  const [names, setNames] = useState<string[]>(() => Array.from({ length: MAX_PRESETS }, (_, i) => props.presets[i]?.name ?? `Bố cục ${i + 1}`));
  const ex = nextExpansion(props.gridSize);
  const friends = props.friendCount ?? 0;
  const free = !!ex && (props.level >= ex.level || friends >= ex.friends);
  const canEarly = !!ex && props.level >= ex.earlyLevel;
  return (
    <div>
      <SectionTitle>Xây Tầng 2 (Không gian VIP & Ban công)</SectionTitle>
      {props.floors >= 2 ? (
        <div className={`${cardHot} p-2.5 text-xs font-bold text-emerald-800`}>
          Quán đã có 2 tầng! Chọn nút <strong>Tầng 2</strong> ở thanh trên cùng của bảng Trang trí để bày bàn ghế VIP và lát sàn gỗ lên lầu.
        </div>
      ) : (
        <div className={`${card} p-2.5`}>
          <p className="text-sm font-black text-stone-800">Mở rộng thêm Tầng 2 + Tặng 1 Cầu thang gỗ</p>
          <p className="mt-0.5 text-[11px] font-semibold text-stone-600">
            Yêu cầu đạt cấp {FLOOR2_UNLOCK.minLevel} (đang cấp {props.level}) và phí xây dựng <Price n={FLOOR2_UNLOCK.coins} />.
          </p>
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              className={btnBuy}
              disabled={props.busy || props.unsaved || props.level < FLOOR2_UNLOCK.minLevel || props.coins < FLOOR2_UNLOCK.coins}
              onClick={() => {
                if (window.confirm(`Xây Tầng 2 với chi phí ${fmt(FLOOR2_UNLOCK.coins)} vàng?`)) props.onUnlockFloor2();
              }}
            >
              Mở Tầng 2 <Price n={FLOOR2_UNLOCK.coins} sign="-" />
            </button>
          </div>
          {props.unsaved && <p className="mt-1 text-right text-[11px] font-bold text-amber-700">Lưu quán trước khi xây tầng</p>}
        </div>
      )}

      <SectionTitle>Dọn nhanh</SectionTitle>
      <div className={`${card} flex items-center gap-2 p-2.5`}>
        <BoxIcon className="size-6 shrink-0 text-amber-800" />
        <p className="min-w-0 flex-1 text-xs font-semibold text-stone-600">Cất mọi đồ vào kho (giữ cửa và bếp đang nấu) để bày lại từ đầu. Chưa lưu cho tới khi bấm Lưu quán.</p>
        <button
          type="button"
          className={btnPlain}
          onClick={() => {
            if (window.confirm("Cất tất cả đồ trong quán vào kho?")) props.onStoreAll();
          }}
        >
          Cất tất cả vào kho
        </button>
      </div>

      <SectionTitle>Mẫu bố cục ({props.presets.length}/{MAX_PRESETS})</SectionTitle>
      {props.unsaved && <p className="mb-2 rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800">Mẫu lưu bố cục đã lưu gần nhất: bấm Lưu quán trước nếu muốn giữ thay đổi đang làm.</p>}
      <ul className="space-y-2">
        {Array.from({ length: MAX_PRESETS }, (_, i) => {
          const p = props.presets[i];
          const canSave = i <= props.presets.length;
          return (
            <li key={i} className={`${card} p-2.5`}>
              <div className="flex items-center gap-2">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-amber-100 text-xs font-black text-amber-800">{i + 1}</span>
                <input
                  value={names[i]}
                  maxLength={24}
                  onChange={(e) => setNames((n) => n.map((x, k) => (k === i ? e.target.value : x)))}
                  aria-label={`Tên mẫu ${i + 1}`}
                  className="min-w-0 flex-1 rounded-lg border border-[#e7d5c0] bg-white px-2 py-1 text-base font-bold text-stone-800 outline-none focus:border-amber-400 sm:text-sm"
                />
                {p && <span className="text-[10px] font-bold text-stone-400">{p.layout.length} đồ</span>}
              </div>
              <div className="mt-2 flex flex-wrap justify-end gap-1.5">
                {p && (
                  <button type="button" className={btnPlain} disabled={props.busy} onClick={() => window.confirm(`Xoá mẫu "${p.name}"?`) && props.onDelete(i)}>
                    Xoá
                  </button>
                )}
                <button type="button" className={btnPlain} disabled={props.busy || !canSave} onClick={() => props.onSave(i, names[i])}>
                  {p ? "Ghi đè" : "Lưu bố cục hiện tại"}
                </button>
                {p && (
                  <button type="button" className={btnGo} disabled={props.busy} onClick={() => props.onApply(i)}>
                    Áp dụng
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <SectionTitle>Mở rộng sàn</SectionTitle>
      {ex ? (
        <div className={`${card} p-2.5`}>
          <p className="text-sm font-black text-stone-800">
            Sàn {props.gridSize}×{props.gridSize} → {ex.size}×{ex.size}
          </p>
          <ul className="mt-1 space-y-0.5 text-[11px] font-semibold text-stone-600">
            <li className={props.level >= ex.level ? "text-emerald-700" : ""}>Miễn phí khi đạt cấp {ex.level} (đang cấp {props.level})</li>
            <li className={friends >= ex.friends ? "text-emerald-700" : ""}>
              Hoặc mở sớm từ cấp {ex.earlyLevel} khi có {ex.friends} bạn bè (đang có {props.friendCount ?? "…"})
            </li>
            <li>
              Hoặc mở sớm từ cấp {ex.earlyLevel} bằng <Price n={ex.coins} />
            </li>
          </ul>
          <div className="mt-2 flex justify-end">
            <button
              type="button"
              className={free ? btnGo : btnBuy}
              disabled={props.busy || props.unsaved || !canEarly || (!free && props.coins < ex.coins)}
              onClick={() => {
                if (free || window.confirm(`Trả ${fmt(ex.coins)} vàng để mở rộng sàn?`)) props.onExpand();
              }}
            >
              {free ? "Mở rộng miễn phí" : <>Mở rộng <Price n={ex.coins} sign="-" /></>}
            </button>
          </div>
          {props.unsaved && <p className="mt-1 text-right text-[11px] font-bold text-amber-700">Lưu quán trước khi mở rộng</p>}
        </div>
      ) : (
        <p className="text-sm text-stone-500">Sàn đã rộng tối đa.</p>
      )}
    </div>
  );
}

export function BuildToolbar(props: { draft: Draft; prev: PrevFull | null; anchor: () => { x: number; y: number } | null; onRotate: () => void; onStore: () => void; onSell: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const { anchor } = props;
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const el = ref.current;
      const a = anchor();
      if (el) {
        if (a) {
          el.style.visibility = "visible";
          el.style.left = `${Math.max(90, Math.min(window.innerWidth - 90, a.x))}px`;
          el.style.top = `${Math.max(96, a.y)}px`;
        } else el.style.visibility = "hidden";
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [anchor]);
  const activeLayout = props.draft.activeFloor === 2 ? props.draft.layoutFloor2 : props.draft.layout;
  const sel = activeLayout.find((i) => i.uid === props.draft.selected);
  const def = sel ? FURNITURE[sel.itemId] : null;
  if (!sel || !def) return null;
  const isNew = props.prev
    ? !props.prev.layout.some((i) => i.uid === sel.uid) && !props.prev.layoutFloor2.some((i) => i.uid === sel.uid) && !props.prev.inventory.some((i) => i.uid === sel.uid)
    : false;
  return (
    <div ref={ref} className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-full" style={{ visibility: "hidden" }}>
      <div className="gm-toolbar pointer-events-auto flex items-center gap-1 rounded-2xl border-2 border-[#e7d5c0] bg-[#fffbf5]/95 p-1 shadow-[0_6px_16px_rgba(63,46,33,.3)]">
        <button type="button" className={btnGo} onClick={props.onRotate}>
          <RotateIcon className="size-4" /> Xoay
        </button>
        {def.kind !== "door" && (
          <button type="button" className={btnPlain} onClick={props.onStore}>
            <BoxIcon className="size-4" /> Cất kho
          </button>
        )}
        {def.sellable && (
          <button type="button" className={btnBuy} onClick={props.onSell}>
            {isNew ? "Huỷ mua" : <>Bán <Price n={Math.floor(def.price * SELL_RATE)} sign="+" /></>}
          </button>
        )}
      </div>
      <span className="mx-auto block size-0 border-x-8 border-t-8 border-x-transparent border-t-[#e7d5c0]" />
    </div>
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
  onCustomize: (id: string, name: string, outfit: Outfit) => void;
  onHire: (role: StaffRole, friendUserId?: string) => void;
  onFindFriends: () => void;
}) {
  const max = levelDef(props.level).maxStaff;
  const full = props.staff.length >= max;
  const [edit, setEdit] = useState<string | null>(props.focus);
  const [custom, setCustom] = useState<string | null>(null);
  const customStaff = custom ? props.staff.find((s) => s.id === custom) : null;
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
            <li key={s.id} className={`${props.focus === s.id ? cardHot : card} p-3`}>
              <div className="flex items-center gap-2">
                <span className="relative size-12 shrink-0 overflow-hidden rounded-full border-b-[3px] border-black/20 shadow ring-2 ring-white" style={{ background: `${s.outfit.color}33` }}>
                  <ChibiPreview id={s.id} role={s.role} outfit={s.outfit} className="absolute left-1/2 top-[3px] size-16 -translate-x-1/2" />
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
                  {open ? "Thu gọn" : "Vai trò"}
                </button>
                <button type="button" className={ghost} onClick={() => setCustom(s.id)}>
                  Tuỳ chỉnh
                </button>
                <button type="button" className={soft} disabled={props.busy} onClick={() => props.onToggle(s.id)}>
                  {s.status === "RESTING" ? "Cho làm tiếp" : "Cho nghỉ"}
                </button>
                <button type="button" className={btnBuy} disabled={props.busy || e >= 100} onClick={() => props.onFeed(s.id)}>
                  Cho ăn / uống
                </button>
              </div>
              {open && <StaffEditor s={s} busy={props.busy} canFire={props.staff.length > 1} onRole={props.onRole} onFire={props.onFire} />}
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
              <li key={r} className={`${card} flex flex-col gap-1 p-2`}>
                <span className="text-xs font-black text-stone-800">{STAFF_ROLE_LABEL[r]}</span>
                <span className="text-[10.5px] font-semibold leading-snug text-stone-500">{ROLE_HINT[r]}</span>
                <button type="button" className={`${btnBuy} mt-auto`} disabled={props.busy || props.coins < STAFF_HIRE_COST[r]} onClick={() => props.onHire(r)}>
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
                  <button key={r} type="button" onClick={() => setFriendRole(r)} className={chip(friendRole === r)}>
                    {STAFF_ROLE_LABEL[r]}
                  </button>
                ))}
              </div>
              <ul className="space-y-1.5">
                {friends.map((f) => (
                  <li key={f.userId} className={`${card} flex items-center gap-1.5 p-2`}>
                    <p className="min-w-0 flex-1 truncate text-sm font-bold text-stone-800">
                      {f.owner} <span className="font-semibold text-stone-500">· {f.name}</span>
                    </p>
                    <button type="button" className={btnCoral} disabled={props.busy || props.coins < STAFF_HIRE_COST[friendRole]} onClick={() => props.onHire(friendRole, f.userId)}>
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
      {customStaff && (
        <StaffCustomizeModal
          key={customStaff.id}
          s={customStaff}
          busy={props.busy}
          onClose={() => setCustom(null)}
          onSave={(name, outfit) => {
            props.onCustomize(customStaff.id, name, outfit);
            setCustom(null);
          }}
        />
      )}
    </Sheet>
  );
}

function StaffEditor(props: { s: StaffView; busy: boolean; canFire: boolean; onRole: (id: string, role: StaffRole) => void; onFire: (id: string) => void }) {
  const { s } = props;
  return (
    <div className="mt-3 space-y-2 rounded-2xl border border-[#e7d5c0] bg-white p-2.5">
      <p className="text-[11px] font-black uppercase tracking-wider text-stone-500">Vai trò</p>
      <div className="flex flex-wrap gap-1">
        {ROLES.map((r) => (
          <button key={r} type="button" disabled={props.busy || r === s.role} className={chip(r === s.role)} onClick={() => props.onRole(s.id, r)}>
            {STAFF_ROLE_LABEL[r]}
          </button>
        ))}
      </div>
      {props.canFire && (
        <div className="flex justify-end pt-1">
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
        </div>
      )}
    </div>
  );
}

const HAIR_LABEL: Record<HairStyle, string> = { short: "Ngắn", bob: "Bob", pony: "Đuôi ngựa", spiky: "Dựng", bun: "Búi", curly: "Xoăn" };
const EYE_LABEL: Record<EyeStyle, string> = { dot: "Tròn", happy: "Cười híp", wink: "Nháy mắt", lash: "Mi cong" };
const HAIR_COLORS = ["#1c1917", "#3f2a1d", "#5b3a29", "#7c2d12", "#b45309", "#facc15", "#e11d48", "#6366f1"];
const SKIN_TONES = ["#fbe0c8", "#f6d3b3", "#f1c29b", "#e8b48a", "#d39b72", "#a86b47"];
const APRON_COLORS = ["#ffffff", "#fde68a", "#fecdd3", "#bae6fd", "#bbf7d0", "#1e293b"];

function Swatches({ list, value, onPick, label }: { list: string[]; value: string; onPick: (c: string) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {list.map((c) => (
        <button key={c} type="button" onClick={() => onPick(c)} className={`size-7 rounded-full ring-2 ring-offset-1 ${value === c ? "ring-stone-800" : "ring-[#e7d5c0]"}`} style={{ background: c }} aria-label={`${label} ${c}`} aria-pressed={value === c} />
      ))}
    </div>
  );
}

/** Tuỳ chỉnh nhân viên: tên, tóc, màu tóc, mắt, da, mũ, áo, màu áo, tạp dề, có hình xem trước trực tiếp */
function StaffCustomizeModal(props: { s: StaffView; busy: boolean; onClose: () => void; onSave: (name: string, outfit: Outfit) => void }) {
  const { s } = props;
  const base = staffBase(s.id);
  const [name, setName] = useState(s.name);
  const [o, setO] = useState<Outfit>({
    ...s.outfit,
    hairStyle: s.outfit.hairStyle ?? defaultHairStyle(s.id, s.role),
    hairColor: s.outfit.hairColor ?? base.hair,
    eyeStyle: s.outfit.eyeStyle ?? "dot",
    skinTone: s.outfit.skinTone ?? base.skin,
    apronColor: s.outfit.apronColor ?? (s.outfit.shirt === "apron" ? s.outfit.color : "#ffffff"),
  });
  const set = (p: Partial<Outfit>) => setO((x) => ({ ...x, ...p }));
  const label = "text-[11px] font-black uppercase tracking-wider text-stone-500";
  return (
    <Modal onClose={props.onClose}>
      <div className="-m-1 max-h-[78dvh] overflow-y-auto p-1">
        <h2 className="text-base font-black text-stone-800">Tuỳ chỉnh nhân viên</h2>
        <div className="mt-2 flex items-center gap-3">
          <span className="gm-preview grid size-28 shrink-0 place-items-center rounded-3xl bg-[radial-gradient(circle_at_50%_40%,#fff,#fde68a)] ring-2 ring-[#e7d5c0]">
            <ChibiPreview id={s.id} role={s.role} outfit={o} className="size-28" />
          </span>
          <label className="min-w-0 flex-1">
            <span className={label}>Tên</span>
            <input
              value={name}
              maxLength={20}
              disabled={!!s.friend}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e7d5c0] bg-white px-2.5 py-1.5 text-base font-bold text-stone-800 outline-none focus:border-amber-400 disabled:bg-stone-100 sm:text-sm"
            />
            {s.friend && <span className="mt-1 block text-[11px] font-semibold text-stone-500">Bạn chơi giữ tên thật</span>}
          </label>
        </div>
        <div className="mt-3 space-y-2">
          <p className={label}>Kiểu tóc</p>
          <div className="flex flex-wrap gap-1">
            {HAIRS.map((h) => (
              <button key={h} type="button" className={chip(o.hairStyle === h)} onClick={() => set({ hairStyle: h })}>
                {HAIR_LABEL[h]}
              </button>
            ))}
          </div>
          <p className={label}>Màu tóc</p>
          <Swatches list={HAIR_COLORS} value={o.hairColor ?? ""} onPick={(c) => set({ hairColor: c })} label="Màu tóc" />
          <p className={label}>Mắt</p>
          <div className="flex flex-wrap gap-1">
            {(Object.keys(EYE_LABEL) as EyeStyle[]).map((e) => (
              <button key={e} type="button" className={chip(o.eyeStyle === e)} onClick={() => set({ eyeStyle: e })}>
                {EYE_LABEL[e]}
              </button>
            ))}
          </div>
          <p className={label}>Màu da</p>
          <Swatches list={SKIN_TONES} value={o.skinTone ?? ""} onPick={(c) => set({ skinTone: c })} label="Màu da" />
          <p className={label}>Mũ</p>
          <div className="flex flex-wrap gap-1">
            {(Object.keys(HAT_LABEL) as HatStyle[]).map((h) => (
              <button key={h} type="button" className={chip(o.hat === h)} onClick={() => set({ hat: h })}>
                {HAT_LABEL[h]}
              </button>
            ))}
          </div>
          <p className={label}>Áo</p>
          <div className="flex flex-wrap gap-1">
            {(Object.keys(SHIRT_LABEL) as ShirtStyle[]).map((h) => (
              <button key={h} type="button" className={chip(o.shirt === h)} onClick={() => set({ shirt: h })}>
                {SHIRT_LABEL[h]}
              </button>
            ))}
          </div>
          <p className={label}>Màu áo</p>
          <Swatches list={COLORS} value={o.color} onPick={(c) => set({ color: c })} label="Màu áo" />
          <p className={label}>Màu tạp dề</p>
          <Swatches list={APRON_COLORS} value={o.apronColor ?? ""} onPick={(c) => set({ apronColor: c })} label="Màu tạp dề" />
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className={ghost} onClick={props.onClose}>
            Huỷ
          </button>
          <button type="button" className={`${btnGo} ${btnBig}`} disabled={props.busy || name.trim().length < 1} onClick={() => props.onSave(name.trim(), o)}>
            Lưu
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ───────── Hộp thoại nhỏ ───────── */

export function RewardIngredients({ list }: { list: DailyReward["ingredients"] }) {
  if (!list.length) return null;
  return (
    <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
      {list.map((i) => (
        <li key={i.id} className="inline-flex items-center gap-1 rounded-full bg-white py-0.5 pl-0.5 pr-2.5 text-xs font-black text-stone-700 ring-1 ring-amber-200">
          <IngredientIllustration id={i.id} className="size-7" />+{i.qty} {i.name}
          {INGREDIENTS[i.id]?.rarity === "rare" && <span className="text-[10px] font-black text-violet-600">hiếm</span>}
        </li>
      ))}
    </ul>
  );
}
