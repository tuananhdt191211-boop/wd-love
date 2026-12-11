"use client";

import { useState } from "react";
import { FURNITURE, FURNITURE_LIST, SELL_RATE } from "../data/furniture";
import { FEED_COST, STAFF_HIRE_COST, levelDef } from "../data/levels";
import { RECIPES, RECIPE_LIST } from "../data/recipes";
import { FLOOR_THEMES, WALL_THEMES } from "../data/themes";
import type { CookSlotView, FriendView, FurnitureKind, InventoryItem, NeighborView, PlacedItem, RecipeDef, StaffRole, StaffView } from "../data/types";
import { layoutCost, menuLimit, type Owned } from "../engine/rules";
import { duration, fmt } from "./api";
import { EnergyBar, Sheet } from "./Hud";
import { BoxIcon, CoinIcon, DishIcon, RotateIcon, StarIcon } from "./icons";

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
                  {cookList.map((rc) => (
                    <RecipeRow key={rc.id} r={rc} speed={def.cookSpeed ?? 1} inMenu={menu.includes(rc.id)}>
                      <button type="button" className={primary} disabled={props.busy || props.coins < rc.costCoins} onClick={() => props.onCook(s.uid, rc.id)}>
                        Nấu <Price n={rc.costCoins} sign="-" />
                      </button>
                    </RecipeRow>
                  ))}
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
            <RecipeRow key={r.id} r={r} speed={1} inMenu={on} locked={locked}>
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

function RecipeRow({ r, speed, inMenu, locked, children }: { r: RecipeDef; speed: number; inMenu: boolean; locked?: boolean; children: React.ReactNode }) {
  return (
    <li className={`flex items-center gap-2 rounded-2xl p-2 ring-1 ${locked ? "bg-stone-50 opacity-60 ring-stone-100" : inMenu ? "bg-rose-50 ring-rose-100" : "bg-white ring-stone-100"}`}>
      <DishIcon {...r} className="size-9 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-stone-800">{r.name}</p>
        <p className="flex flex-wrap items-center gap-x-1.5 text-[11px] font-semibold text-stone-500">
          <span>{duration(r.cookSeconds * speed)}</span>·<span>{r.servings} suất</span>·
          <span className="inline-flex items-center gap-0.5">
            {fmt(r.sellCoins)}
            <CoinIcon className="size-3" />
            /suất
          </span>
        </p>
      </div>
      {children}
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
  onTheme: (kind: "floor" | "wall", id: string) => void;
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
              ["theme", "Nền & tường"],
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
            {(
              [
                ["floor", "Gạch nền", FLOOR_THEMES, draft.floorTheme, props.prev.floorTheme],
                ["wall", "Màu tường", WALL_THEMES, draft.wallTheme, props.prev.wallTheme],
              ] as const
            ).map(([kind, label, list, cur, owned]) => (
              <div key={kind}>
                <SectionTitle>{label}</SectionTitle>
                <ul className="grid grid-cols-2 gap-2">
                  {list.map((t) => {
                    const locked = t.unlockLevel > props.level;
                    return (
                      <li key={t.id}>
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => props.onTheme(kind, t.id)}
                          className={`flex w-full items-center gap-2 rounded-2xl p-2 text-left ring-2 transition disabled:opacity-50 ${cur === t.id ? "bg-rose-50 ring-rose-400" : "bg-white ring-stone-100"}`}
                        >
                          <span className="grid size-9 shrink-0 grid-cols-2 overflow-hidden rounded-lg ring-1 ring-black/10">
                            <span style={{ background: t.colors.a }} />
                            <span style={{ background: t.colors.b }} />
                            <span style={{ background: t.colors.b }} />
                            <span style={{ background: t.colors.a }} />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-black text-stone-800">{t.name}</span>
                            <span className="block text-[11px] font-semibold text-stone-500">
                              {locked ? `Cấp ${t.unlockLevel}` : owned === t.id ? "Đang dùng" : t.price ? <Price n={t.price} /> : "Miễn phí"}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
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

export function StaffPanel(props: {
  staff: StaffView[];
  level: number;
  coins: number;
  friends: FriendView[];
  busy: boolean;
  focus: string | null;
  onClose: () => void;
  onToggle: (id: string) => void;
  onFeed: (id: string) => void;
  onHire: (role: StaffRole, friendRestaurantId?: string) => void;
}) {
  const max = levelDef(props.level).maxStaff;
  const full = props.staff.length >= max;
  return (
    <Sheet title={`Nhân viên (${props.staff.length}/${max})`} onClose={props.onClose}>
      <ul className="space-y-2">
        {props.staff.map((s) => {
          const e = Math.round(s.energy);
          return (
            <li key={s.id} className={`rounded-2xl p-3 ring-1 ${props.focus === s.id ? "bg-rose-50 ring-rose-200" : "bg-amber-50 ring-amber-100"}`}>
              <div className="flex items-center gap-2">
                <span className="size-8 shrink-0 rounded-full ring-2 ring-white" style={{ background: s.outfitColor }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-black text-stone-800">
                    {s.name} <span className="font-semibold text-stone-500">· {s.role === "CHEF" ? "Đầu bếp" : "Phục vụ"}</span>
                    {s.friend && <span className="ml-1 rounded-full bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-700">bạn chơi</span>}
                  </p>
                  <p className="text-[11px] font-semibold text-stone-500">
                    {s.status === "RESTING" ? "Đang nghỉ, hồi sức dần" : e <= 0 ? "Ngủ gật vì kiệt sức" : e < 20 ? "Mệt, đi chậm" : "Đang làm"} · năng lượng {e}
                  </p>
                </div>
              </div>
              <div className="mt-2">
                <EnergyBar value={e} />
              </div>
              <div className="mt-2 flex flex-wrap justify-end gap-1.5">
                <button type="button" className={soft} disabled={props.busy} onClick={() => props.onToggle(s.id)}>
                  {s.status === "RESTING" ? "Cho làm tiếp" : "Cho nghỉ"}
                </button>
                <button type="button" className={primary} disabled={props.busy || props.coins < FEED_COST || e >= 100} onClick={() => props.onFeed(s.id)}>
                  Cho ăn tăng lực <Price n={FEED_COST} sign="-" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <SectionTitle>Thuê thêm</SectionTitle>
      {full ? (
        <p className="text-sm text-stone-500">Đủ người cho cấp {props.level}. Lên cấp để thuê thêm.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={soft} disabled={props.busy || props.coins < STAFF_HIRE_COST.CHEF} onClick={() => props.onHire("CHEF")}>
              Đầu bếp mới <Price n={STAFF_HIRE_COST.CHEF} sign="-" />
            </button>
            <button type="button" className={soft} disabled={props.busy || props.coins < STAFF_HIRE_COST.WAITER} onClick={() => props.onHire("WAITER")}>
              Phục vụ mới <Price n={STAFF_HIRE_COST.WAITER} sign="-" />
            </button>
          </div>
          {props.friends.length > 0 && (
            <>
              <p className="mb-1.5 mt-3 text-xs font-bold text-stone-500">Hoặc mời bạn chơi về làm (nhân vật mang tên bạn ấy):</p>
              <ul className="space-y-1.5">
                {props.friends.map((f) => (
                  <li key={f.restaurantId} className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-white p-2 ring-1 ring-stone-100">
                    <p className="min-w-0 flex-1 truncate text-sm font-bold text-stone-800">
                      {f.name} <span className="font-semibold text-stone-500">· {f.restaurant}</span>
                    </p>
                    <button type="button" className={ghost} disabled={props.busy || props.coins < STAFF_HIRE_COST.CHEF} onClick={() => props.onHire("CHEF", f.restaurantId)}>
                      Làm bếp
                    </button>
                    <button type="button" className={ghost} disabled={props.busy || props.coins < STAFF_HIRE_COST.WAITER} onClick={() => props.onHire("WAITER", f.restaurantId)}>
                      Phục vụ
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </Sheet>
  );
}

/* ───────── Hàng xóm ───────── */

export function NeighborsPanel({ list, busy, onClose, onVisit }: { list: NeighborView[]; busy: boolean; onClose: () => void; onVisit: (id: string) => void }) {
  return (
    <Sheet title="Hàng xóm trên phố" onClose={onClose}>
      {list.length ? (
        <ul className="space-y-2">
          {list.map((n) => (
            <li key={n.id} className="flex items-center gap-2 rounded-2xl bg-amber-50 p-2.5 ring-1 ring-amber-100">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-sm font-black text-rose-600 ring-1 ring-rose-100">{n.level}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black text-stone-800">{n.name}</p>
                <p className="flex items-center gap-1 text-[11px] font-semibold text-stone-500">
                  của {n.owner} · <StarIcon className="size-3" /> {n.popularity}
                  {n.helpedToday && <span className="text-emerald-600">· đã phụ hôm nay</span>}
                </p>
              </div>
              <button type="button" className={primary} disabled={busy} onClick={() => onVisit(n.id)}>
                Ghé thăm
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-stone-500">Phố còn vắng. Rủ bạn bè vào mở quán để ghé thăm nhau nhé.</p>
      )}
    </Sheet>
  );
}

/* ───────── Hộp thoại nhỏ ───────── */

export function NameModal({ name, busy, onSave, onClose }: { name: string; busy: boolean; onSave: (n: string) => void; onClose: () => void }) {
  const [v, setV] = useState(name);
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-stone-900/40 p-4" onClick={onClose}>
      <form
        className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          onSave(v);
        }}
      >
        <h2 className="text-lg font-black text-stone-800">Đổi tên quán</h2>
        <input
          autoFocus
          value={v}
          onChange={(e) => setV(e.target.value)}
          maxLength={40}
          className="mt-3 w-full rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-base font-bold text-stone-800 outline-none focus:border-rose-400"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className={ghost} onClick={onClose}>
            Huỷ
          </button>
          <button type="submit" className={primary} disabled={busy || v.trim().length < 2}>
            Lưu tên
          </button>
        </div>
      </form>
    </div>
  );
}

export function GiftModal({ reward, onClose }: { reward: { kind: "coins" | "popularity"; amount: number }; onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-stone-900/40 p-4" onClick={onClose}>
      <div className="w-full max-w-xs rounded-3xl bg-gradient-to-b from-rose-50 to-amber-50 p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-xs font-black uppercase tracking-widest text-rose-500">Hộp quà hôm nay</p>
        <div className="mx-auto mt-4 grid size-24 place-items-center rounded-full bg-white shadow-inner">
          {reward.kind === "coins" ? <CoinIcon className="size-14" /> : <StarIcon className="size-14" />}
        </div>
        <p className="mt-4 text-3xl font-black text-stone-800">
          +{reward.amount} {reward.kind === "coins" ? "vàng" : "nổi tiếng"}
        </p>
        <button type="button" className={`${primary} mt-5 px-6 py-2 text-sm`} onClick={onClose}>
          Tuyệt!
        </button>
      </div>
    </div>
  );
}

