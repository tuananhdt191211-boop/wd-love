"use client";

import { levelProgress } from "../data/levels";
import { fmt } from "./api";
import { BackIcon, ChairIcon, CloseIcon, CoinIcon, FitIcon, GiftIcon, HomeIcon, MinusIcon, PeopleIcon, PlusIcon, PotIcon, StarIcon, StreetIcon } from "./icons";

const pill = "flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-sm font-extrabold text-stone-800 shadow-md ring-1 ring-amber-900/10";

export function TopHud(props: {
  name: string;
  exp: number;
  coins: number;
  popularity: number;
  canClaimDaily: boolean;
  onName: () => void;
  onDaily: () => void;
}) {
  const p = levelProgress(props.exp);
  const pct = p.need ? Math.min(100, (p.into / p.need) * 100) : 100;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-start gap-2 px-2 pt-[max(env(safe-area-inset-top),0.5rem)] sm:px-4">
      <button type="button" onClick={props.onName} className="pointer-events-auto flex min-w-0 items-center gap-2 rounded-2xl bg-white/90 py-1 pl-1 pr-3 shadow-md ring-1 ring-amber-900/10">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-rose-500 to-orange-400 text-lg font-black text-white">{p.level}</span>
        <span className="min-w-0 text-left">
          <span className="block max-w-[9.5rem] truncate text-sm font-black text-stone-800 sm:max-w-[14rem]">{props.name}</span>
          <span className="mt-0.5 block h-1.5 w-28 overflow-hidden rounded-full bg-stone-200 sm:w-36">
            <span className="block h-full rounded-full bg-violet-500" style={{ width: `${pct}%` }} />
          </span>
          <span className="block text-[10px] font-bold text-stone-500">{p.need ? `EXP ${fmt(p.into)}/${fmt(p.need)}` : "Cấp tối đa"}</span>
        </span>
      </button>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        <span className={pill}>
          <CoinIcon />
          {fmt(props.coins)}
        </span>
        <span className={pill} title="Độ nổi tiếng">
          <StarIcon />
          {props.popularity}
          <span className="text-[10px] font-bold text-stone-400">/100</span>
        </span>
        {props.canClaimDaily && (
          <button type="button" onClick={props.onDaily} className="pointer-events-auto grid size-10 place-items-center rounded-full bg-white shadow-md ring-2 ring-rose-300" aria-label="Hộp quà hằng ngày">
            <GiftIcon className="size-7 animate-bounce" />
          </button>
        )}
      </div>
    </div>
  );
}

const DOCK = [
  { id: "menu", label: "Thực đơn & Bếp", short: "Bếp", Icon: PotIcon },
  { id: "build", label: "Trang trí & Kho", short: "Trang trí", Icon: ChairIcon },
  { id: "staff", label: "Nhân viên", short: "Nhân viên", Icon: PeopleIcon },
  { id: "neighbors", label: "Hàng xóm", short: "Hàng xóm", Icon: StreetIcon },
] as const;

export type DockId = (typeof DOCK)[number]["id"];

export function Dock({ active, onPick, badge }: { active: string | null; onPick: (id: DockId) => void; badge: Partial<Record<DockId, boolean>> }) {
  return (
    <nav className="absolute inset-x-0 bottom-0 z-20 flex justify-center px-2 pb-[max(env(safe-area-inset-bottom),0.6rem)]">
      <div className="flex w-full max-w-md justify-between gap-1 rounded-3xl bg-white/95 p-1.5 shadow-xl ring-1 ring-amber-900/10">
        {DOCK.map(({ id, label, short, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onPick(id)}
            className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold transition ${active === id ? "bg-rose-500 text-white" : "text-stone-600 hover:bg-amber-50"}`}
            aria-label={label}
          >
            <Icon />
            <span className="whitespace-nowrap">{short}</span>
            {badge[id] && <span className="absolute right-3 top-1 size-2.5 rounded-full bg-rose-500 ring-2 ring-white" />}
          </button>
        ))}
      </div>
    </nav>
  );
}

export function ZoomControls({ onIn, onOut, onFit }: { onIn: () => void; onOut: () => void; onFit: () => void }) {
  const b = "grid size-10 place-items-center rounded-full bg-white/90 text-stone-700 shadow-md ring-1 ring-amber-900/10";
  return (
    <div className="absolute right-2 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-2 sm:right-4">
      <button type="button" className={b} onClick={onIn} aria-label="Phóng to">
        <PlusIcon />
      </button>
      <button type="button" className={b} onClick={onOut} aria-label="Thu nhỏ">
        <MinusIcon />
      </button>
      <button type="button" className={b} onClick={onFit} aria-label="Vừa màn hình">
        <FitIcon />
      </button>
    </div>
  );
}

export function Hint({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom),0.6rem)+4.6rem)] z-10 flex justify-center px-4">
      <p className="rounded-full bg-stone-900/80 px-4 py-2 text-center text-xs font-bold text-white shadow-lg">{text}</p>
    </div>
  );
}

export function Toast({ text, tone }: { text: string; tone: "ok" | "err" | "info" }) {
  const c = tone === "err" ? "bg-rose-600" : tone === "ok" ? "bg-emerald-600" : "bg-stone-800";
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[calc(max(env(safe-area-inset-top),0.5rem)+4.5rem)] z-40 flex justify-center px-4">
      <p role="status" className={`${c} max-w-md rounded-2xl px-4 py-2.5 text-center text-sm font-bold text-white shadow-xl`}>
        {text}
      </p>
    </div>
  );
}

export function VisitBanner(props: { name: string; owner: string; level: number; popularity: number; canHelp: boolean; busy: boolean; onHelp: () => void; onHome: () => void }) {
  return (
    <div className="absolute inset-x-0 top-0 z-20 flex justify-center px-2 pt-[max(env(safe-area-inset-top),0.5rem)]">
      <div className="flex w-full max-w-xl flex-wrap items-center gap-2 rounded-3xl bg-white/95 p-2 shadow-xl ring-1 ring-amber-900/10">
        <button type="button" onClick={props.onHome} className="grid size-10 place-items-center rounded-full bg-stone-100 text-stone-700" aria-label="Về quán mình">
          <BackIcon />
        </button>
        <div className="min-w-[10rem] flex-1">
          <p className="truncate text-sm font-black text-stone-800">{props.name}</p>
          <p className="flex items-center gap-1 text-xs font-semibold text-stone-500">
            Quán của {props.owner} · Cấp {props.level} · <StarIcon className="size-3.5" /> {props.popularity}
          </p>
        </div>
        <button
          type="button"
          disabled={!props.canHelp || props.busy}
          onClick={props.onHelp}
          className="flex items-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-r from-rose-500 to-orange-400 px-4 py-2 text-sm font-black text-white shadow disabled:from-stone-300 disabled:to-stone-300"
        >
          {props.canHelp ? (
            <>
              Phụ quán (+35 <CoinIcon className="size-4" />)
            </>
          ) : (
            "Đã phụ hôm nay"
          )}
        </button>
        <button type="button" onClick={props.onHome} className="flex items-center gap-1 whitespace-nowrap rounded-full bg-stone-800 px-4 py-2 text-sm font-bold text-white">
          <HomeIcon className="size-4" /> Về quán mình
        </button>
      </div>
    </div>
  );
}

/** Khung bảng trượt: đáy màn hình trên điện thoại, cột phải trên máy tính */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <section className="absolute inset-x-0 bottom-0 z-30 flex max-h-[72dvh] flex-col rounded-t-3xl bg-white shadow-2xl ring-1 ring-amber-900/10 sm:inset-x-auto sm:bottom-24 sm:right-4 sm:max-h-[calc(100dvh-8rem)] sm:w-[400px] sm:rounded-3xl">
      <header className="flex items-center justify-between gap-2 border-b border-amber-100 px-4 py-3">
        <h2 className="text-base font-black text-stone-800">{title}</h2>
        <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full bg-stone-100 text-stone-600" aria-label="Đóng">
          <CloseIcon />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3">{children}</div>
      {footer && <footer className="border-t border-amber-100 px-4 py-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">{footer}</footer>}
    </section>
  );
}

export function EnergyBar({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value));
  const c = v > 50 ? "bg-emerald-500" : v > 20 ? "bg-amber-500" : "bg-rose-500";
  return (
    <span className="block h-2 w-full overflow-hidden rounded-full bg-stone-200">
      <span className={`block h-full rounded-full ${c}`} style={{ width: `${v}%` }} />
    </span>
  );
}
