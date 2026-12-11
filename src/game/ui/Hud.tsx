"use client";

import { useState } from "react";
import { levelProgress } from "../data/levels";
import type { VisitAction } from "../data/types";
import { starsOf } from "../engine/rules";
import { fmt } from "./api";
import { BackIcon, BasketIcon, ChairIcon, CloseIcon, CoinIcon, FitIcon, GiftIcon, HomeIcon, MinusIcon, PenIcon, PeopleIcon, PlusIcon, PotIcon, QuizIcon, StarIcon, StreetIcon } from "./icons";

const pill = "flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-sm font-extrabold text-stone-800 shadow-md ring-1 ring-amber-900/10";

export function TopHud(props: {
  name: string;
  exp: number;
  coins: number;
  popularity: number;
  canClaimDaily: boolean;
  quizLeft: number;
  editable: boolean;
  busy: boolean;
  onRename: (name: string) => void;
  onDaily: () => void;
  onQuiz: () => void;
}) {
  const p = levelProgress(props.exp);
  const pct = p.need ? Math.min(100, (p.into / p.need) * 100) : 100;
  const [editing, setEditing] = useState(false);
  const [v, setV] = useState(props.name);
  const stars = starsOf(props.popularity);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-start gap-2 px-2 pt-[max(env(safe-area-inset-top),0.5rem)] sm:px-4">
      <div className="pointer-events-auto flex min-w-0 items-center gap-2 rounded-2xl bg-white/90 py-1 pl-1 pr-3 shadow-md ring-1 ring-amber-900/10">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-rose-500 to-orange-400 text-lg font-black text-white" title="Cấp quán">
          {p.level}
        </span>
        <span className="min-w-0 text-left">
          {editing ? (
            <form
              className="flex items-center gap-1"
              onSubmit={(e) => {
                e.preventDefault();
                if (v.trim().length >= 2 && v.trim() !== props.name) props.onRename(v.trim());
                setEditing(false);
              }}
            >
              <input
                autoFocus
                value={v}
                maxLength={40}
                onChange={(e) => setV(e.target.value)}
                onBlur={() => setEditing(false)}
                onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
                aria-label="Tên quán"
                className="w-36 rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-base font-black text-stone-800 outline-none focus:border-rose-400 sm:w-48 sm:text-sm"
              />
            </form>
          ) : (
            <button
              type="button"
              disabled={!props.editable || props.busy}
              onClick={() => {
                setV(props.name);
                setEditing(true);
              }}
              className="block max-w-[9.5rem] truncate text-left text-sm font-black text-stone-800 disabled:cursor-default sm:max-w-[14rem]"
              title={props.editable ? "Bấm để đổi tên quán" : undefined}
            >
              {props.name}
              {props.editable && <PenIcon className="ml-1 inline size-3 text-stone-400" />}
            </button>
          )}
          <span className="mt-0.5 block h-1.5 w-28 overflow-hidden rounded-full bg-stone-200 sm:w-36">
            <span className="block h-full rounded-full bg-violet-500" style={{ width: `${pct}%` }} />
          </span>
          <span className="block text-[10px] font-bold text-stone-500">{p.need ? `EXP ${fmt(p.into)}/${fmt(p.need)}` : "Cấp tối đa"}</span>
        </span>
      </div>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        <span className={pill}>
          <CoinIcon />
          {fmt(props.coins)}
        </span>
        <span className={pill} title={`Độ nổi tiếng ${props.popularity}/100`} aria-label={`${stars} trên 5 sao`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <StarIcon key={i} className="size-4" fill={i < stars ? "#facc15" : "#e7e5e4"} />
          ))}
        </span>
        {props.quizLeft > 0 && (
          <button type="button" onClick={props.onQuiz} className="pointer-events-auto relative grid size-10 place-items-center rounded-full bg-white text-violet-600 shadow-md ring-2 ring-violet-200" aria-label="Đố vui ẩm thực">
            <QuizIcon className="size-6" />
            <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-violet-600 text-[10px] font-black text-white">{props.quizLeft}</span>
          </button>
        )}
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
  { id: "pantry", label: "Kho nguyên liệu & Chợ đổi", short: "Kho & Chợ", Icon: BasketIcon },
  { id: "build", label: "Trang trí & Chủ đề", short: "Trang trí", Icon: ChairIcon },
  { id: "staff", label: "Nhân viên & Bạn bè", short: "Nhân viên", Icon: PeopleIcon },
  { id: "social", label: "Hàng xóm & Bảng xếp hạng", short: "Hàng xóm", Icon: StreetIcon },
] as const;

export type DockId = (typeof DOCK)[number]["id"];

export function Dock({ active, onPick, badge }: { active: string | null; onPick: (id: DockId) => void; badge: Partial<Record<DockId, boolean>> }) {
  return (
    <nav className="absolute inset-x-0 bottom-0 z-20 flex justify-center px-2 pb-[max(env(safe-area-inset-bottom),0.6rem)]">
      <div className="flex w-full max-w-lg justify-between gap-0.5 rounded-3xl bg-white/95 p-1.5 shadow-xl ring-1 ring-amber-900/10">
        {DOCK.map(({ id, label, short, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onPick(id)}
            className={`relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-2xl px-0.5 py-1.5 text-[10.5px] font-bold transition sm:text-[11px] ${active === id ? "bg-rose-500 text-white" : "text-stone-600 hover:bg-amber-50"}`}
            aria-label={label}
            title={label}
          >
            <Icon />
            <span className="whitespace-nowrap">{short}</span>
            {badge[id] && <span className="absolute right-2 top-1 size-2.5 rounded-full bg-rose-500 ring-2 ring-white" />}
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

const VISIT_ACTIONS = [
  { id: "CLEAN", label: "Dọn bàn", reward: "+35" },
  { id: "SWEEP", label: "Quét vỉa hè", reward: "+20" },
  { id: "EAT", label: "Ăn thử", reward: "EXP" },
] as const;

export function VisitBanner(props: {
  name: string;
  owner: string;
  level: number;
  popularity: number;
  done: readonly VisitAction[];
  isFriend: boolean;
  busy: boolean;
  onAction: (a: VisitAction) => void;
  onAddFriend: () => void;
  onHome: () => void;
}) {
  return (
    <div className="absolute inset-x-0 top-0 z-20 flex justify-center px-2 pt-[max(env(safe-area-inset-top),0.5rem)]">
      <div className="w-full max-w-xl rounded-3xl bg-white/95 p-2 shadow-xl ring-1 ring-amber-900/10">
        <div className="flex items-center gap-2">
          <button type="button" onClick={props.onHome} className="grid size-10 shrink-0 place-items-center rounded-full bg-stone-100 text-stone-700" aria-label="Về quán mình">
            <BackIcon />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-black text-stone-800">{props.name}</p>
            <p className="flex items-center gap-1 text-xs font-semibold text-stone-500">
              Quán của {props.owner} · Cấp {props.level} · <StarIcon className="size-3.5" fill="#facc15" /> {starsOf(props.popularity)}/5
            </p>
          </div>
          {!props.isFriend && (
            <button type="button" disabled={props.busy} onClick={props.onAddFriend} className="whitespace-nowrap rounded-full bg-violet-100 px-3 py-2 text-xs font-black text-violet-700 disabled:opacity-50">
              Kết bạn
            </button>
          )}
          <button type="button" onClick={props.onHome} className="hidden items-center gap-1 whitespace-nowrap rounded-full bg-stone-800 px-4 py-2 text-sm font-bold text-white sm:flex">
            <HomeIcon className="size-4" /> Về quán
          </button>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {VISIT_ACTIONS.map((a) => {
            const done = props.done.includes(a.id);
            return (
              <button
                key={a.id}
                type="button"
                disabled={done || props.busy}
                onClick={() => props.onAction(a.id)}
                className="flex min-w-0 flex-col items-center rounded-2xl bg-gradient-to-r from-rose-500 to-orange-400 px-1 py-1.5 text-xs font-black text-white shadow disabled:from-stone-200 disabled:to-stone-200 disabled:text-stone-500"
              >
                <span className="whitespace-nowrap">{a.label}</span>
                <span className="flex items-center gap-0.5 text-[10px] font-bold opacity-90">
                  {done ? (
                    "Đã làm hôm nay"
                  ) : a.reward === "EXP" ? (
                    "+EXP, nguyên liệu"
                  ) : (
                    <>
                      {a.reward} <CoinIcon className="size-3" />
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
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
