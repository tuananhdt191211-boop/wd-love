"use client";

import { createContext, useContext, type ReactNode } from "react";
import { INV_TEXT, type InvLang } from "./i18n";

/** Ngôn ngữ thiệp cho các client component bên trong (màn mở thiệp, đếm ngược, hộp quà, nhạc, form của khách) */
const Ctx = createContext<InvLang>("vi");

export function InvLangProvider({ lang, children }: { lang: InvLang; children: ReactNode }) {
  return <Ctx value={lang}>{children}</Ctx>;
}

export const useInvLang = () => useContext(Ctx);
export const useInvText = () => INV_TEXT[useContext(Ctx)];
