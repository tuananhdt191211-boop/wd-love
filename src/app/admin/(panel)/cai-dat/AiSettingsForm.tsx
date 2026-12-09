"use client";

import { useActionState, useRef, useState } from "react";
import { updateAiSettings } from "@/app/actions/admin";

type Preset = { id: string; label: string; baseUrl: string; model: string; keyUrl: string; note: string };
type Values = { AI_BASE_URL: string; AI_API_KEY: string; AI_MODEL: string };

/** Cấu hình Trợ lý AI: chọn nhanh một nhà cung cấp miễn phí hoặc tự nhập endpoint tương thích OpenAI */
export function AiSettingsForm({ initial, presets }: { initial: Values; presets: readonly Preset[] }) {
  const [state, action, pending] = useActionState(updateAiSettings, {});
  const v = { ...initial, ...state.values };
  const [base, setBase] = useState(v.AI_BASE_URL);
  const [model, setModel] = useState(v.AI_MODEL);
  // Kết quả Kiểm tra có thể điền sẵn model mới (model cũ bị nhà cung cấp ngừng): cập nhật ô Model theo kết quả đó
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (state.values?.AI_MODEL) setModel(state.values.AI_MODEL);
  }
  const test = useRef<HTMLInputElement>(null);
  const preset = presets.find((p) => base && p.baseUrl === base);
  const [message, ...rest] = (state.message ?? "").split("\n");
  const models = rest.join("").replace(/^Model có sẵn: /, "").split(", ").filter(Boolean);

  return (
    <form action={action} className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
      <input ref={test} type="hidden" name="test" defaultValue="0" />
      <div className="space-y-2 text-sm text-stone-500">
        <p>
          Dùng cho: <b>tìm Studio cưới bằng câu hỏi</b>, <b>Trợ lý viết blog</b> và <b>AI kiểm tra</b> bài blog / yêu cầu nhận trang trước khi bạn duyệt. AI chỉ
          gợi ý, không tự đăng hay tự duyệt gì.
        </p>
        <p>Chọn nhanh một nhà cung cấp miễn phí, lấy khóa ở trang của họ, dán vào rồi bấm <b>Kiểm tra</b>. Để trống địa chỉ là tắt AI.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setBase(p.baseUrl);
              setModel(p.model);
            }}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${preset?.id === p.id ? "bg-stone-900 text-white ring-stone-900" : "bg-white text-stone-700 ring-stone-300 hover:ring-stone-500"}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      {preset && (
        <p className="rounded-xl bg-sky-50 px-4 py-3 text-xs text-sky-900">
          {preset.note}{" "}
          <a href={preset.keyUrl} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
            Lấy khóa ↗
          </a>
        </p>
      )}

      <label className="block">
        <span className="field-label">Địa chỉ API (tương thích OpenAI)</span>
        <input name="AI_BASE_URL" value={base} onChange={(e) => setBase(e.target.value)} spellCheck={false} autoComplete="off" placeholder="https://…/v1" className="field-input font-mono text-sm" />
        {state.errors?.AI_BASE_URL && <span className="mt-1 block text-xs text-red-600">{state.errors.AI_BASE_URL[0]}</span>}
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">Khóa API</span>
          <input name="AI_API_KEY" defaultValue={v.AI_API_KEY} type="password" spellCheck={false} autoComplete="off" placeholder="(Ollama để trống)" className="field-input font-mono text-sm" />
          {state.errors?.AI_API_KEY && <span className="mt-1 block text-xs text-red-600">{state.errors.AI_API_KEY[0]}</span>}
        </label>
        <label className="block">
          <span className="field-label">Model</span>
          <input name="AI_MODEL" value={model} onChange={(e) => setModel(e.target.value)} list="ai-models" spellCheck={false} autoComplete="off" className="field-input font-mono text-sm" />
          <datalist id="ai-models">
            {models.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
          {state.errors?.AI_MODEL && <span className="mt-1 block text-xs text-red-600">{state.errors.AI_MODEL[0]}</span>}
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} onClick={() => test.current && (test.current.value = "0")} className="btn-primary disabled:opacity-50">
          {pending ? "Đang xử lý…" : "Lưu cấu hình AI"}
        </button>
        <button
          type="submit"
          disabled={pending || !base}
          onClick={() => test.current && (test.current.value = "1")}
          className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:border-stone-500 disabled:opacity-50"
        >
          Kiểm tra (chưa lưu)
        </button>
      </div>
      {message && <p className={`text-sm ${state.ok ? "text-emerald-700" : "text-red-600"}`}>{message}</p>}
      {models.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-stone-500">
            Có {models.length} model (nên dùng xếp trước). Bấm để chọn, rồi bấm <b>Kiểm tra</b> lại hoặc <b>Lưu</b>:
          </p>
          <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
            {models.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModel(m)}
                className={`rounded-full px-2.5 py-1 font-mono text-[11px] ring-1 transition ${m === model ? "bg-stone-900 text-white ring-stone-900" : "bg-stone-50 text-stone-700 ring-stone-200 hover:ring-stone-400"}`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
