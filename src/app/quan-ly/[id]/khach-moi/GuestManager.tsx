"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import { addGuests, deleteGuests, markGuestsSent, updateGuest, type GuestActionState } from "@/app/actions/guests";
import { SIDE_LABEL, isSide } from "@/lib/events";
import {
  DEFAULT_INVITE_MESSAGE,
  GUEST_LIMITS,
  STATUS_LABEL,
  guestLink,
  inviteMessage,
  nameKey,
  type GuestStatus,
} from "@/lib/guests";
import { Icon } from "@/components/MenuIcon";

export type GuestRow = {
  id: string;
  token: string;
  name: string;
  side: string;
  group: string | null;
  phone: string | null;
  note: string | null;
  sent: boolean;
  openCount: number;
  lastOpenAt: string | null;
  status: GuestStatus;
  /** Số người sẽ đến (theo câu trả lời RSVP) */
  people: number;
  /** Câu trả lời đoán theo tên (gửi từ link chung), không chắc chắn */
  guessed: boolean;
};

type Props = {
  weddingId: string;
  baseUrl: string;
  couple: string;
  dateText: string;
  hasSides: boolean;
  guests: GuestRow[];
};

const STATUS_CHIP: Record<GuestStatus, string> = {
  new: "bg-stone-100 text-stone-600",
  sent: "bg-sky-50 text-sky-700",
  opened: "bg-violet-50 text-violet-700",
  yes: "bg-emerald-50 text-emerald-700",
  no: "bg-stone-200 text-stone-600",
  maybe: "bg-amber-50 text-amber-700",
};

const FILTERS: [string, string][] = [
  ["all", "Tất cả"],
  ["new", "Chưa gửi"],
  ["waiting", "Đã gửi, chưa xem"],
  ["opened", "Đã xem, chưa trả lời"],
  ["yes", "Sẽ đến"],
  ["maybe", "Chưa chắc"],
  ["no", "Không đến"],
];

function matches(g: GuestRow, f: string) {
  if (f === "all") return true;
  if (f === "waiting") return g.status === "sent";
  return g.status === f;
}

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (m < 60) return `${Math.max(1, m)} phút trước`;
  if (m < 60 * 24) return `${Math.round(m / 60)} giờ trước`;
  return `${Math.round(m / 60 / 24)} ngày trước`;
};

function csvCell(v: string | number | null) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function download(name: string, text: string) {
  // BOM để Excel đọc đúng tiếng Việt
  const url = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function GuestManager({ weddingId, baseUrl, couple, dateText, hasSides, guests }: Props) {
  const [, start] = useTransition();
  const [panel, setPanel] = useState<"add" | "msg" | null>(guests.length ? null : "add");
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [side, setSide] = useState("");
  const [group, setGroup] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const storeKey = `guest-msg:${weddingId}`;
  const [template, setTemplate] = useState(() =>
    typeof window === "undefined" ? DEFAULT_INVITE_MESSAGE : (localStorage.getItem(storeKey) ?? DEFAULT_INVITE_MESSAGE),
  );

  const groups = useMemo(() => [...new Set(guests.map((g) => g.group).filter((x): x is string => !!x))].sort(), [guests]);
  const shown = useMemo(() => {
    const k = nameKey(q);
    return guests.filter(
      (g) =>
        matches(g, filter) &&
        (!side || g.side === side) &&
        (!group || (group === "-" ? !g.group : g.group === group)) &&
        (!k || nameKey(`${g.name} ${g.group ?? ""} ${g.phone ?? ""}`).includes(k)),
    );
  }, [guests, filter, q, side, group]);

  const stats = useMemo(
    () => ({
      total: guests.length,
      sent: guests.filter((g) => g.sent).length,
      // Đã trả lời thì chắc chắn đã xem (lượt xem có thể không đếm được, VD trình duyệt chặn JS)
      opened: guests.filter((g) => g.openCount > 0 || ["yes", "no", "maybe"].includes(g.status)).length,
      yes: guests.filter((g) => g.status === "yes").length,
      people: guests.reduce((s, g) => s + g.people, 0),
      no: guests.filter((g) => g.status === "no").length,
    }),
    [guests],
  );

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2600);
  };
  const linkOf = (g: GuestRow) => guestLink(baseUrl, g);
  const messageOf = (g: GuestRow) => inviteMessage(template, { ten: g.name, link: linkOf(g), cap_doi: couple, ngay: dateText });

  async function send(g: GuestRow) {
    const text = messageOf(g);
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ text });
      } else {
        await navigator.clipboard.writeText(text);
        flash(`Đã sao chép lời mời cho ${g.name}: dán vào Zalo / Messenger`);
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") return; // người dùng đóng bảng chia sẻ
      await navigator.clipboard.writeText(text).catch(() => {});
      flash("Đã sao chép lời mời");
    }
    if (!g.sent) start(() => markGuestsSent(weddingId, [g.id], true));
  }

  async function copyLink(g: GuestRow) {
    await navigator.clipboard.writeText(linkOf(g));
    flash("Đã sao chép link riêng");
  }

  const selected = guests.filter((g) => picked.has(g.id));
  const allShownPicked = shown.length > 0 && shown.every((g) => picked.has(g.id));

  async function copySelected() {
    await navigator.clipboard.writeText(selected.map(messageOf).join("\n\n———\n\n"));
    start(() => markGuestsSent(weddingId, selected.map((g) => g.id), true));
    flash(`Đã sao chép ${selected.length} lời mời`);
  }

  function exportCsv() {
    const head = ["Tên khách", "Nhóm", "Bên", "SĐT", "Trạng thái", "Số người đến", "Lượt xem", "Link riêng", "Ghi chú"];
    const lines = shown.map((g) =>
      [g.name, g.group, isSide(g.side) ? SIDE_LABEL[g.side] : "", g.phone, STATUS_LABEL[g.status], g.people || "", g.openCount, linkOf(g), g.note]
        .map(csvCell)
        .join(","),
    );
    download(`khach-moi-${new Date().toISOString().slice(0, 10)}.csv`, [head.join(","), ...lines].join("\n"));
  }

  return (
    <div className="space-y-5">
      {/* Tổng quan */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Khách mời" value={stats.total} />
        <Stat label="Đã gửi thiệp" value={stats.sent} sub={stats.total ? `${Math.round((stats.sent / stats.total) * 100)}%` : undefined} />
        <Stat label="Đã xem thiệp" value={stats.opened} />
        <Stat label="Sẽ đến" value={stats.yes} sub={stats.people ? `${stats.people} người${stats.no ? ` · ${stats.no} từ chối` : ""}` : undefined} />
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setPanel(panel === "add" ? null : "add")} className="btn-primary px-4 py-2 text-sm">
          ＋ Thêm khách
        </button>
        <button type="button" onClick={() => setPanel(panel === "msg" ? null : "msg")} className="btn-secondary px-4 py-2 text-sm">
          <Icon name="invite" /> Lời mời gửi kèm
        </button>
        {guests.length > 0 && (
          <button type="button" onClick={exportCsv} className="btn-secondary px-4 py-2 text-sm">
            <Icon name="download" /> Xuất Excel (CSV)
          </button>
        )}
      </div>

      {panel === "add" && <AddPanel weddingId={weddingId} hasSides={hasSides} groups={groups} onDone={flash} />}

      {panel === "msg" && (
        <div className="card space-y-3">
          <label className="block">
            <span className="field-label">Lời mời gửi kèm link (dùng cho nút Gửi)</span>
            <textarea
              value={template}
              onChange={(e) => {
                setTemplate(e.target.value);
                localStorage.setItem(storeKey, e.target.value);
              }}
              rows={4}
              className="field-input"
            />
          </label>
          <p className="text-xs text-stone-500">
            Chèn <code>{"{ten}"}</code> tên khách, <code>{"{link}"}</code> link riêng, <code>{"{cap_doi}"}</code> tên cô dâu chú rể,{" "}
            <code>{"{ngay}"}</code> ngày cưới.{" "}
            <button
              type="button"
              className="font-semibold text-rose-600 hover:underline"
              onClick={() => {
                setTemplate(DEFAULT_INVITE_MESSAGE);
                localStorage.removeItem(storeKey);
              }}
            >
              Dùng lời mặc định
            </button>
          </p>
          {guests[0] && (
            <p className="whitespace-pre-line rounded-xl bg-stone-50 p-3 text-sm text-stone-700">{messageOf(guests[0])}</p>
          )}
        </div>
      )}

      {guests.length > 0 && (
        <div className="card space-y-4 !p-0">
          {/* Bộ lọc */}
          <div className="space-y-3 border-b border-stone-100 p-4">
            <div className="flex flex-wrap gap-2">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm tên, nhóm, SĐT…"
                className="field-input min-w-0 flex-1 !py-2 sm:max-w-xs"
              />
              {hasSides && (
                <select value={side} onChange={(e) => setSide(e.target.value)} className="field-input w-auto !py-2">
                  <option value="">Cả hai họ</option>
                  <option value="groom">Nhà trai</option>
                  <option value="bride">Nhà gái</option>
                  <option value="both">Khách chung</option>
                </select>
              )}
              {groups.length > 0 && (
                <select value={group} onChange={(e) => setGroup(e.target.value)} className="field-input w-auto !py-2">
                  <option value="">Mọi nhóm</option>
                  {groups.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                  <option value="-">Chưa xếp nhóm</option>
                </select>
              )}
            </div>
            <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
              {FILTERS.map(([v, label]) => {
                const n = guests.filter((g) => matches(g, v)).length;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setFilter(v)}
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      filter === v ? "bg-stone-900 text-white" : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    {label} <span className="opacity-60">{n}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chọn nhiều */}
          <div className="flex flex-wrap items-center gap-3 px-4 text-sm">
            <label className="flex items-center gap-2 text-stone-600">
              <input
                type="checkbox"
                checked={allShownPicked}
                onChange={() => setPicked(allShownPicked ? new Set() : new Set(shown.map((g) => g.id)))}
              />
              Chọn {shown.length} khách đang hiện
            </label>
            {selected.length > 0 && (
              <>
                <span className="text-stone-400">·</span>
                <button type="button" onClick={copySelected} className="font-semibold text-rose-600 hover:underline">
                  Sao chép {selected.length} lời mời
                </button>
                <button
                  type="button"
                  onClick={() => start(() => markGuestsSent(weddingId, selected.map((g) => g.id), true))}
                  className="text-stone-600 hover:underline"
                >
                  Đánh dấu đã gửi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!confirm(`Xóa ${selected.length} khách khỏi danh sách? Link riêng của họ vẫn mở được thiệp nhưng không còn ghi tên.`)) return;
                    start(() => deleteGuests(weddingId, selected.map((g) => g.id)));
                    setPicked(new Set());
                  }}
                  className="text-red-600 hover:underline"
                >
                  Xóa
                </button>
              </>
            )}
          </div>

          <ul className="divide-y divide-stone-100">
            {shown.map((g) => (
              <li key={g.id} className="px-4 py-3">
                {editing === g.id ? (
                  <EditGuest weddingId={weddingId} guest={g} hasSides={hasSides} groups={groups} onClose={() => setEditing(null)} />
                ) : (
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      className="mt-1.5"
                      checked={picked.has(g.id)}
                      onChange={() => {
                        const next = new Set(picked);
                        if (next.has(g.id)) next.delete(g.id);
                        else next.add(g.id);
                        setPicked(next);
                      }}
                      aria-label={`Chọn ${g.name}`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="font-semibold text-stone-900">{g.name}</p>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_CHIP[g.status]}`}>
                          {STATUS_LABEL[g.status]}
                          {g.people > 0 && ` · ${g.people} người`}
                          {g.guessed && " (?)"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-stone-500">
                        {[
                          g.group,
                          hasSides && isSide(g.side) && g.side !== "both" ? SIDE_LABEL[g.side] : null,
                          g.phone,
                          g.openCount > 0 && g.lastOpenAt ? `xem ${g.openCount} lần · ${ago(g.lastOpenAt)}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                        {g.guessed && <span title="Khách trả lời từ link chung, khớp theo tên"> · trả lời từ link chung</span>}
                      </p>
                      {g.note && <p className="mt-1 text-xs italic text-stone-500">{g.note}</p>}
                    </div>
                    <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => send(g)}
                        className="rounded-full bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-600"
                      >
                        {g.sent ? "Gửi lại" : "Gửi"}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyLink(g)}
                        title="Sao chép link riêng"
                        className="rounded-full border border-stone-200 px-2.5 py-1.5 text-xs text-stone-600 hover:bg-stone-50"
                      >
                        <Icon name="link" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(g.id)}
                        title="Sửa"
                        className="rounded-full border border-stone-200 px-2.5 py-1.5 text-xs text-stone-600 hover:bg-stone-50"
                      >
                        <Icon name="edit" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
            {shown.length === 0 && <li className="px-4 py-8 text-center text-sm text-stone-500">Không có khách nào khớp bộ lọc.</li>}
          </ul>
        </div>
      )}

      {toast && (
        <div className="above-tabbar fixed inset-x-0 bottom-6 z-50 flex justify-center px-4" role="status">
          <p className="rounded-full bg-stone-900 px-4 py-2 text-sm text-white shadow-lg">{toast}</p>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: number; sub?: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white/80 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-stone-900">{value.toLocaleString("vi-VN")}</p>
      {sub && <p className="text-xs text-stone-500">{sub}</p>}
    </div>
  );
}

function SideSelect({ defaultValue = "both" }: { defaultValue?: string }) {
  return (
    <label className="block">
      <span className="field-label">Khách của</span>
      <select name="side" defaultValue={defaultValue} className="field-input">
        <option value="both">Cả hai họ</option>
        <option value="groom">Nhà trai</option>
        <option value="bride">Nhà gái</option>
      </select>
    </label>
  );
}

function AddPanel({ weddingId, hasSides, groups, onDone }: { weddingId: string; hasSides: boolean; groups: string[]; onDone: (m: string) => void }) {
  const [state, action, pending] = useActionState(async (prev: GuestActionState, fd: FormData) => {
    const res = await addGuests(weddingId, prev, fd);
    if (res.ok && res.message) onDone(res.message);
    return res;
  }, {});
  return (
    <form action={action} className="card space-y-4">
      <label className="block">
        <span className="field-label">Tên khách, mỗi dòng một khách</span>
        <textarea
          name="text"
          rows={7}
          required
          className="field-input font-mono text-sm"
          placeholder={"Anh Nam và gia đình\nChị Lan + người thương | Đồng nghiệp | 0901234567\nBác Hùng | Họ hàng"}
        />
      </label>
      <p className="text-xs text-stone-500">
        Dán thẳng từ Excel / Google Sheets được (cột Tên, Nhóm, SĐT), hoặc ngăn cột bằng dấu <code>|</code>. Tên trùng với danh sách sẽ được bỏ qua.
        Tối đa {GUEST_LIMITS.perPaste} khách mỗi lần.
      </p>
      <div className={`grid gap-3 ${hasSides ? "sm:grid-cols-2" : ""}`}>
        <label className="block">
          <span className="field-label">Nhóm cho cả danh sách (nếu dòng không ghi)</span>
          <input name="group" list="guest-groups" maxLength={GUEST_LIMITS.group} placeholder="VD: Bạn đại học" className="field-input" />
          <datalist id="guest-groups">
            {groups.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </label>
        {hasSides && <SideSelect />}
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button disabled={pending} className="btn-primary px-5 py-2 text-sm">
        {pending ? "Đang thêm…" : "Thêm vào danh sách"}
      </button>
    </form>
  );
}

function EditGuest({
  weddingId,
  guest,
  hasSides,
  groups,
  onClose,
}: {
  weddingId: string;
  guest: GuestRow;
  hasSides: boolean;
  groups: string[];
  onClose: () => void;
}) {
  const [, start] = useTransition();
  const [state, action, pending] = useActionState(async (prev: GuestActionState, fd: FormData) => {
    const res = await updateGuest(weddingId, guest.id, prev, fd);
    if (res.ok) onClose();
    return res;
  }, {});
  return (
    <form action={action} className="space-y-3 rounded-2xl bg-stone-50 p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">Tên trên thiệp</span>
          <input name="name" defaultValue={guest.name} required maxLength={GUEST_LIMITS.name} className="field-input" />
        </label>
        <label className="block">
          <span className="field-label">Nhóm</span>
          <input name="group" defaultValue={guest.group ?? ""} list="guest-groups-edit" maxLength={GUEST_LIMITS.group} className="field-input" />
          <datalist id="guest-groups-edit">
            {groups.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </label>
        <label className="block">
          <span className="field-label">Số điện thoại</span>
          <input name="phone" defaultValue={guest.phone ?? ""} inputMode="tel" maxLength={GUEST_LIMITS.phone} className="field-input" />
        </label>
        {hasSides ? <SideSelect defaultValue={guest.side} /> : <input type="hidden" name="side" value={guest.side} />}
        <label className="block sm:col-span-2">
          <span className="field-label">Ghi chú (chỉ bạn thấy)</span>
          <input name="note" defaultValue={guest.note ?? ""} maxLength={GUEST_LIMITS.note} className="field-input" />
        </label>
      </div>
      <p className="text-xs text-stone-500">Đổi tên thì link đã gửi vẫn hiện tên mới.</p>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={pending} className="btn-primary px-4 py-2 text-sm">
          Lưu
        </button>
        <button type="button" onClick={onClose} className="btn-secondary px-4 py-2 text-sm">
          Hủy
        </button>
        {guest.sent && (
          <button
            type="button"
            onClick={() => start(() => markGuestsSent(weddingId, [guest.id], false))}
            className="text-sm text-stone-600 hover:underline"
          >
            Đánh dấu chưa gửi
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            if (confirm(`Xóa ${guest.name} khỏi danh sách?`)) start(() => deleteGuests(weddingId, [guest.id]));
          }}
          className="ml-auto text-sm text-red-600 hover:underline"
        >
          Xóa khách
        </button>
      </div>
    </form>
  );
}
