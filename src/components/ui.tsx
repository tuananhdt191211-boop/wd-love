"use client";

import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";
import { T } from "@/components/T";

export function SubmitButton({ children, className = "" }: { children: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`btn-primary ${className}`}>
      {pending ? <T vi="Đang xử lý…" en="Working…" /> : children}
    </button>
  );
}

type FieldProps = {
  label: string;
  name: string;
  errors?: string[];
  hint?: string;
};

export function Field({ label, name, errors, hint, ...rest }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <input name={name} className="field-input" aria-invalid={!!errors?.length} {...rest} />
      {hint && !errors?.length && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
      <FieldErrors errors={errors} />
    </label>
  );
}

export function TextArea({
  label,
  name,
  errors,
  hint,
  ...rest
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      <textarea name={name} rows={4} className="field-input" aria-invalid={!!errors?.length} {...rest} />
      {hint && !errors?.length && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
      <FieldErrors errors={errors} />
    </label>
  );
}

export function FieldErrors({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return <span className="mt-1 block text-sm text-red-600">{errors[0]}</span>;
}

export function FormMessage({ message, ok }: { message?: string; ok?: boolean }) {
  if (!message) return null;
  return (
    <p
      role="status"
      className={`rounded-lg px-4 py-3 text-sm ${ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}
    >
      {message}
    </p>
  );
}
