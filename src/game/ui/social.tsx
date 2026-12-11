"use client";

import { useState } from "react";
import { INGREDIENTS, INGREDIENT_LIST } from "../data/ingredients";
import { MAX_OPEN_TRADES } from "../data/levels";
import type { DailyReward, FriendsDTO, PlayerView, QuizView, TradeView } from "../data/types";
import { type Pantry } from "../engine/rules";
import { fmt } from "./api";
import { btnBig, btnBuy, btnCoral, btnGo, btnPlain, card, cardHot, chip, sectionTitle } from "./cozy";
import { CoinIcon, IngredientIllustration, QuizScrollIcon, StarIcon } from "./GameIcons";
import { Modal, Sheet, rating } from "./Hud";
import { RewardIngredients } from "./panels";

const ghost = btnPlain;
const tabCls = chip;

function Ing({ id, qty }: { id: string; qty?: number }) {
  const d = INGREDIENTS[id];
  return (
    <span className="inline-flex items-center gap-1 font-bold">
      <IngredientIllustration id={id} className="size-6" />
      {qty !== undefined && <span>{qty}</span>}
      {d?.name ?? id}
    </span>
  );
}

/* ───────── Kho nguyên liệu & Chợ đổi ───────── */

export function PantryPanel(props: {
  pantry: Pantry;
  coins: number;
  trades: TradeView[] | null;
  busy: boolean;
  onClose: () => void;
  onBuy: (id: string, qty: number) => void;
  onCreate: (t: { offerIng: string; offerQty: number; wantIng: string; wantQty: number }) => void;
  onAccept: (id: string) => void;
  onCancel: (id: string) => void;
}) {
  const [tab, setTab] = useState<"kho" | "cho">("kho");
  const owned = INGREDIENT_LIST.filter((i) => (props.pantry[i.id] ?? 0) > 0);
  const [offer, setOffer] = useState(owned[0]?.id ?? "");
  const [want, setWant] = useState(INGREDIENT_LIST.find((i) => i.rarity === "rare")?.id ?? "");
  const [ratio, setRatio] = useState<"1:1" | "2:1" | "1:2">("1:1");
  const [oq, wq] = ratio.split(":").map(Number);
  const mine = (props.trades ?? []).filter((t) => t.mine);
  const others = (props.trades ?? []).filter((t) => !t.mine);

  return (
    <Sheet title="Kho nguyên liệu & Chợ đổi" onClose={props.onClose}>
      <div className="mb-3 flex gap-1">
        <button type="button" className={tabCls(tab === "kho")} onClick={() => setTab("kho")}>
          Kho & mua
        </button>
        <button type="button" className={tabCls(tab === "cho")} onClick={() => setTab("cho")}>
          Chợ đổi {others.length ? `(${others.length})` : ""}
        </button>
      </div>
      {tab === "kho" ? (
        <ul className="space-y-1.5">
          {INGREDIENT_LIST.map((i) => {
            const have = props.pantry[i.id] ?? 0;
            return (
              <li key={i.id} className={`${i.rarity === "rare" ? "rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-50 shadow-[0_2px_0_#fcd34d]" : card} flex items-center gap-2 p-2`}>
                <IngredientIllustration id={i.id} className="size-11" label={i.name} />
                <p className="min-w-0 flex-1 text-sm font-bold text-stone-800">
                  {i.name} <span className="font-black text-stone-500">× {have}</span>
                  <span className="block text-[11px] font-semibold text-stone-500">
                    {i.rarity === "rare" ? (
                      "Hiếm: có từ hộp quà, đố vui hoặc đổi ở chợ"
                    ) : (
                      <span className="inline-flex items-center gap-0.5">
                        {i.price} <CoinIcon className="size-3" /> / phần
                      </span>
                    )}
                  </span>
                </p>
                {i.rarity === "common" && (
                  <>
                    <button type="button" className={btnBuy} disabled={props.busy || props.coins < i.price} onClick={() => props.onBuy(i.id, 1)}>
                      +1
                    </button>
                    <button type="button" className={btnBuy} disabled={props.busy || props.coins < i.price * 5} onClick={() => props.onBuy(i.id, 5)}>
                      +5
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <>
          <div className={`${card} p-3`}>
            <p className="text-xs font-black text-stone-700">Rao đổi ({mine.length}/{MAX_OPEN_TRADES})</p>
            <p className="mb-2 text-[11px] font-semibold text-stone-500">Nguyên liệu đem rao được giữ lại; huỷ lời rao thì trả về kho.</p>
            {owned.length ? (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">
                  {(["1:1", "2:1", "1:2"] as const).map((r) => (
                    <button key={r} type="button" className={tabCls(ratio === r)} onClick={() => setRatio(r)}>
                      Đưa {r.split(":")[0]} lấy {r.split(":")[1]}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-xs font-bold text-stone-600">
                  <span className="w-10 shrink-0">Đưa {oq}</span>
                  <select value={offer} onChange={(e) => setOffer(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-amber-200 bg-white px-2 py-1.5 text-base font-bold text-stone-800 sm:text-sm">
                    {owned.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} (có {props.pantry[i.id]})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-stone-600">
                  <span className="w-10 shrink-0">Lấy {wq}</span>
                  <select value={want} onChange={(e) => setWant(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-amber-200 bg-white px-2 py-1.5 text-base font-bold text-stone-800 sm:text-sm">
                    {INGREDIENT_LIST.filter((i) => i.id !== offer).map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                        {i.rarity === "rare" ? " (hiếm)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex justify-end">
                  <button
                    type="button"
                    className={btnCoral}
                    disabled={props.busy || !offer || !want || offer === want || (props.pantry[offer] ?? 0) < oq || mine.length >= MAX_OPEN_TRADES}
                    onClick={() => props.onCreate({ offerIng: offer, offerQty: oq, wantIng: want, wantQty: wq })}
                  >
                    Đăng lời rao
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-stone-500">Kho trống, chưa có gì để đổi.</p>
            )}
          </div>
          {mine.length > 0 && (
            <>
              <h3 className={sectionTitle}>Lời rao của bạn</h3>
              <ul className="space-y-1.5">
                {mine.map((t) => (
                  <li key={t.id} className={`${card} flex items-center gap-2 p-2 text-xs`}>
                    <p className="flex min-w-0 flex-1 flex-wrap items-center gap-1 text-stone-700">
                      Đưa <Ing id={t.offerIng} qty={t.offerQty} /> lấy <Ing id={t.wantIng} qty={t.wantQty} />
                    </p>
                    <button type="button" className={ghost} disabled={props.busy} onClick={() => props.onCancel(t.id)}>
                      Huỷ
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <h3 className={sectionTitle}>Người khác đang rao</h3>
          {props.trades === null ? (
            <p className="text-sm text-stone-500">Đang tải chợ…</p>
          ) : others.length ? (
            <ul className="space-y-1.5">
              {others.map((t) => {
                const can = (props.pantry[t.wantIng] ?? 0) >= t.wantQty;
                return (
                  <li key={t.id} className={`${card} flex items-center gap-2 p-2 text-xs`}>
                    <div className="min-w-0 flex-1 text-stone-700">
                      <p className="font-black text-stone-800">{t.owner}</p>
                      <p className="flex flex-wrap items-center gap-1">
                        Cho <Ing id={t.offerIng} qty={t.offerQty} /> · cần <Ing id={t.wantIng} qty={t.wantQty} />
                      </p>
                    </div>
                    <button type="button" className={btnCoral} disabled={props.busy || !can} onClick={() => props.onAccept(t.id)}>
                      {can ? "Đổi" : "Chưa đủ"}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-stone-500">Chợ đang vắng. Đăng một lời rao để bạn bè đổi giúp.</p>
          )}
        </>
      )}
    </Sheet>
  );
}

/* ───────── Hàng xóm & Bảng xếp hạng ───────── */

type FriendAction = "request" | "accept" | "remove";

function PlayerRow({ p, children, rank, me }: { p: PlayerView; children?: React.ReactNode; rank?: number; me?: boolean }) {
  return (
    <li className={`${me ? cardHot : card} flex items-center gap-2 p-2.5`}>
      <span
        className={`grid size-10 shrink-0 place-items-center rounded-xl border-b-[3px] text-sm font-black ${
          rank === 1 ? "border-amber-700 bg-gradient-to-b from-yellow-200 to-amber-400 text-amber-950" : rank === 2 ? "border-slate-500 bg-gradient-to-b from-slate-100 to-slate-300 text-slate-800" : rank === 3 ? "border-orange-800 bg-gradient-to-b from-orange-200 to-orange-400 text-orange-950" : "border-rose-200 bg-white text-rose-600"
        }`}
      >
        {rank ?? p.level}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-black text-stone-800">{p.name}</p>
        <p className="flex flex-wrap items-center gap-1 text-[11px] font-semibold text-stone-500">
          {me ? "Quán của bạn" : `của ${p.owner}`} · Cấp {p.level} · <StarIcon className="size-3.5" /> {rating(p.popularity)}
          {rank !== undefined && <span className="font-black text-violet-700">· {fmt(p.weekExp)} EXP tuần</span>}
          {p.doneToday.length > 0 && <span className="text-emerald-600">· đã giúp {p.doneToday.length}/3</span>}
        </p>
      </div>
      {children}
    </li>
  );
}

export function SocialPanel(props: {
  data: FriendsDTO | null;
  busy: boolean;
  onClose: () => void;
  onVisit: (restaurantId: string) => void;
  onFriend: (action: FriendAction, userId: string) => void;
}) {
  const d = props.data;
  const [tab, setTab] = useState<"ban" | "tim" | "moi" | "bxh">("ban");
  const visit = (p: PlayerView) => (
    <button type="button" className={btnCoral} disabled={props.busy} onClick={() => props.onVisit(p.restaurantId)}>
      Ghé
    </button>
  );
  return (
    <Sheet title="Hàng xóm & Bảng xếp hạng" onClose={props.onClose}>
      <div className="mb-3 flex flex-wrap gap-1">
        <button type="button" className={tabCls(tab === "ban")} onClick={() => setTab("ban")}>
          Bạn bè {d ? `(${d.friends.length})` : ""}
        </button>
        <button type="button" className={tabCls(tab === "tim")} onClick={() => setTab("tim")}>
          Tìm quán
        </button>
        <button type="button" className={tabCls(tab === "moi")} onClick={() => setTab("moi")}>
          Lời mời {d && d.incoming.length ? <span className="rounded-full bg-rose-500 px-1.5 text-white">{d.incoming.length}</span> : null}
        </button>
        <button type="button" className={tabCls(tab === "bxh")} onClick={() => setTab("bxh")}>
          BXH tuần
        </button>
      </div>
      {!d ? (
        <p className="py-6 text-center text-sm text-stone-500">Đang tải…</p>
      ) : tab === "ban" ? (
        d.friends.length ? (
          <>
            <p className="mb-2 text-[11px] font-semibold text-stone-500">Ghé quán bạn để dọn bàn, quét vỉa hè, ăn thử: mỗi việc 1 lần mỗi ngày.</p>
            <ul className="space-y-2">
              {d.friends.map((p) => (
                <PlayerRow key={p.userId} p={p}>
                  {visit(p)}
                </PlayerRow>
              ))}
            </ul>
          </>
        ) : (
          <p className="py-6 text-center text-sm text-stone-500">Chưa có bạn. Sang “Tìm quán” để kết bạn với hàng xóm.</p>
        )
      ) : tab === "tim" ? (
        d.suggestions.length ? (
          <ul className="space-y-2">
            {d.suggestions.map((p) => (
              <PlayerRow key={p.userId} p={p}>
                <button type="button" className={btnPlain} disabled={props.busy} onClick={() => props.onFriend("request", p.userId)}>
                  Kết bạn
                </button>
                {visit(p)}
              </PlayerRow>
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center text-sm text-stone-500">Phố còn vắng. Rủ bạn bè vào mở quán để ghé thăm nhau nhé.</p>
        )
      ) : tab === "moi" ? (
        <>
          <h3 className={sectionTitle}>Mời bạn</h3>
          {d.incoming.length ? (
            <ul className="space-y-2">
              {d.incoming.map((p) => (
                <PlayerRow key={p.userId} p={p}>
                  <button type="button" className={btnGo} disabled={props.busy} onClick={() => props.onFriend("accept", p.userId)}>
                    Đồng ý
                  </button>
                  <button type="button" className={ghost} disabled={props.busy} onClick={() => props.onFriend("remove", p.userId)}>
                    Bỏ qua
                  </button>
                </PlayerRow>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-stone-500">Chưa có lời mời nào.</p>
          )}
          <h3 className={sectionTitle}>Bạn đã mời</h3>
          {d.outgoing.length ? (
            <ul className="space-y-2">
              {d.outgoing.map((p) => (
                <PlayerRow key={p.userId} p={p}>
                  <button type="button" className={ghost} disabled={props.busy} onClick={() => props.onFriend("remove", p.userId)}>
                    Huỷ
                  </button>
                </PlayerRow>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-stone-500">Không có lời mời đang chờ.</p>
          )}
        </>
      ) : d.leaderboard.length ? (
        <>
          <p className="mb-2 text-[11px] font-semibold text-stone-500">EXP kiếm được từ thứ Hai tuần này (giờ Việt Nam).</p>
          <ol className="space-y-2">
            {d.leaderboard.map((p, i) => (
              <PlayerRow key={p.userId} p={p} rank={i + 1} me={p.me}>
                {!p.me && visit(p)}
              </PlayerRow>
            ))}
          </ol>
        </>
      ) : (
        <p className="py-6 text-center text-sm text-stone-500">Tuần mới chưa ai ghi điểm. Bán món để lên bảng!</p>
      )}
    </Sheet>
  );
}

/* ───────── Đố vui ẩm thực ───────── */

export interface QuizResult {
  correct: boolean;
  answer: number;
  choice: number;
  reward: DailyReward;
  quizLeft: number;
}

export function QuizModal(props: { question: QuizView | null; result: QuizResult | null; busy: boolean; onAnswer: (i: number) => void; onNext: () => void; onClose: () => void }) {
  const q = props.question;
  const r = props.result;
  return (
    <Modal onClose={props.onClose} tone="violet">
        <p className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-violet-600">
          <QuizScrollIcon className="size-7" />
          Đố vui ẩm thực {q ? `· câu ${q.index}/${q.total}` : ""}
        </p>
        {!q ? (
          <p className="py-8 text-center text-sm font-bold text-stone-500">Đang lấy câu hỏi…</p>
        ) : (
          <>
            <h2 className="mt-2 text-base font-black leading-snug text-stone-800">{q.question}</h2>
            <ul className="mt-3 space-y-2">
              {q.options.map((o, i) => {
                const state = !r ? "idle" : i === r.answer ? "right" : i === r.choice ? "wrong" : "idle";
                return (
                  <li key={i}>
                    <button
                      type="button"
                      disabled={props.busy || !!r}
                      onClick={() => props.onAnswer(i)}
                      className={`w-full rounded-2xl border-b-4 px-4 py-2.5 text-left text-sm font-bold ring-2 transition-all active:translate-y-[3px] active:border-b-0 disabled:active:translate-y-0 disabled:active:border-b-4 ${
                        state === "right" ? "border-emerald-500 bg-emerald-100 text-emerald-900 ring-emerald-400" : state === "wrong" ? "border-rose-500 bg-rose-100 text-rose-900 ring-rose-400" : "border-[#e7d5c0] bg-white text-stone-800 ring-[#e7d5c0] hover:ring-violet-300"
                      }`}
                    >
                      {o}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {r && (
          <div className="mt-4 text-center">
            <p className={`text-lg font-black ${r.correct ? "text-emerald-600" : "text-rose-600"}`}>{r.correct ? "Chính xác!" : "Chưa đúng rồi"}</p>
            {r.correct && (
              <p className="mt-1 inline-flex items-center gap-1 text-sm font-black text-stone-700">
                +{r.reward.coins} <CoinIcon className="size-4" /> · +{r.reward.exp} EXP
              </p>
            )}
            <RewardIngredients list={r.reward.ingredients} />
          </div>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className={ghost} onClick={props.onClose}>
            Đóng
          </button>
          {r && r.quizLeft > 0 && (
            <button type="button" className={`${btnGo} ${btnBig}`} disabled={props.busy} onClick={props.onNext}>
              Câu tiếp ({r.quizLeft})
            </button>
          )}
        </div>
    </Modal>
  );
}
