"use client";

import { useRef, useState } from "react";
import { FieldErrors } from "@/components/ui";
import { formatWeddingDate, formatWeddingTime, parseVietnamDateTime } from "@/lib/dates";
import { MAX_EXTRA_EVENTS, SIDES, type EventInput, type Side } from "@/lib/events";
import { formatLunarDate } from "@/lib/lunar";

type Item = EventInput & { key: number };

type Props = {
  /** JSON mảng EventInput ("" = chưa có lễ thêm) */
  defaultValue: string;
  errors?: string[];
  /** Báo form cha làm mới khung xem trước */
  onChange: () => void;
  /** Địa chỉ nhà trai / nhà gái đã điền ở bước Cặp đôi, để điền sẵn cho lễ tại tư gia */
  familyAddress: (side: "groom" | "bride") => string;
};

const PRESETS: { label: string; make: (addr: Props["familyAddress"]) => EventInput }[] = [
  {
    label: "Lễ Vu Quy (nhà gái)",
    make: (addr) => ({ title: "Lễ Vu Quy", date: "", venueName: "Tư gia nhà gái", venueAddress: addr("bride"), mapUrl: "", side: "bride" }),
  },
  {
    label: "Lễ Thành Hôn (nhà trai)",
    make: (addr) => ({ title: "Lễ Thành Hôn", date: "", venueName: "Tư gia nhà trai", venueAddress: addr("groom"), mapUrl: "", side: "groom" }),
  },
  {
    label: "Tiệc cưới",
    make: () => ({ title: "Tiệc Cưới", date: "", venueName: "", venueAddress: "", mapUrl: "", side: "both" }),
  },
  {
    label: "Lễ khác",
    make: () => ({ title: "", date: "", venueName: "", venueAddress: "", mapUrl: "", side: "both" }),
  },
];

function parse(value: string): Item[] {
  try {
    const list = JSON.parse(value || "[]");
    return Array.isArray(list) ? list.slice(0, MAX_EXTRA_EVENTS).map((e, i) => ({ ...e, key: i })) : [];
  } catch {
    return [];
  }
}

/**
 * Các lễ ngoài lễ chính, VD lễ Vu Quy ở nhà gái và lễ Thành Hôn ở nhà trai khác ngày, khác nơi.
 * Gửi lên form qua input ẩn name="extraEvents" (JSON). Ô nhập không có name nhưng vẫn `required`,
 * nên trình duyệt chặn gửi khi còn trống (form cha mở đúng bước và chỉ ô thiếu).
 */
export function EventsEditor({ defaultValue, errors, onChange, familyAddress }: Props) {
  const [items, setItems] = useState(() => parse(defaultValue));
  const nextKey = useRef(items.length);

  const update = (next: Item[]) => {
    setItems(next);
    onChange(); // debounce ở form cha: đọc input ẩn sau khi đã render giá trị mới
  };
  const set = (key: number, patch: Partial<EventInput>) => update(items.map((e) => (e.key === key ? { ...e, ...patch } : e)));
  const add = (e: EventInput) => update([...items, { ...e, key: nextKey.current++ }]);
  const json = items.length
    ? JSON.stringify(
        items.map(({ title, date, venueName, venueAddress, mapUrl, side }) => ({ title, date, venueName, venueAddress, mapUrl, side })),
      )
    : "";

  return (
    <div className="space-y-4">
      <input type="hidden" name="extraEvents" value={json} />

      {items.map((e, i) => {
        const date = parseVietnamDateTime(e.date);
        return (
          <fieldset key={e.key} className="rounded-xl border border-stone-200 p-4">
            <legend className="flex items-center gap-2 px-1 text-sm font-semibold">
              Lễ thêm {i + 1}
              <button
                type="button"
                onClick={() => update(items.filter((x) => x.key !== e.key))}
                className="text-xs font-normal text-red-600 hover:underline"
              >
                Xóa lễ này
              </button>
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="field-label">Tên lễ *</span>
                <input
                  value={e.title}
                  onChange={(ev) => set(e.key, { title: ev.target.value })}
                  required
                  maxLength={40}
                  list="event-titles"
                  placeholder="Lễ Vu Quy"
                  className="field-input"
                />
              </label>
              <label className="block">
                <span className="field-label">Dành cho</span>
                <select value={e.side} onChange={(ev) => set(e.key, { side: ev.target.value as Side })} className="field-input">
                  {SIDES.map(([v, label]) => (
                    <option key={v} value={v}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="field-label">Ngày giờ *</span>
                <input
                  type="datetime-local"
                  value={e.date}
                  onChange={(ev) => set(e.key, { date: ev.target.value })}
                  required
                  className="field-input"
                />
                {date && (
                  <span className="mt-1 block text-xs text-stone-600">
                    <span className="capitalize">{formatWeddingDate(date)}</span> lúc {formatWeddingTime(date)} · Âm lịch:{" "}
                    {formatLunarDate(date)}
                  </span>
                )}
              </label>
              <label className="block">
                <span className="field-label">Địa điểm *</span>
                <input
                  value={e.venueName}
                  onChange={(ev) => set(e.key, { venueName: ev.target.value })}
                  required
                  maxLength={120}
                  placeholder="Tư gia nhà gái"
                  className="field-input"
                />
              </label>
              <label className="block">
                <span className="field-label">Địa chỉ *</span>
                <input
                  value={e.venueAddress}
                  onChange={(ev) => set(e.key, { venueAddress: ev.target.value })}
                  required
                  maxLength={250}
                  className="field-input"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="field-label">Link Google Maps</span>
                <input
                  type="url"
                  value={e.mapUrl}
                  onChange={(ev) => set(e.key, { mapUrl: ev.target.value })}
                  maxLength={500}
                  placeholder="https://maps.app.goo.gl/... (không bắt buộc)"
                  className="field-input"
                />
              </label>
            </div>
          </fieldset>
        );
      })}

      <FieldErrors errors={errors} />

      {items.length < MAX_EXTRA_EVENTS && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-semibold text-stone-700">+ Thêm lễ:</span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => add(p.make(familyAddress))}
              className="rounded-full border border-dashed border-stone-400 px-3 py-1 text-sm text-stone-700 hover:border-brand hover:text-brand"
            >
              {p.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
