"use client";

import dynamic from "next/dynamic";
import { GameSplash } from "./GameSplash";

/** PixiJS chỉ chạy trên trình duyệt: nạp động, không render phía server */
const GameClient = dynamic(() => import("./GameClient"), { ssr: false, loading: () => <GameSplash /> });

export function GameLoader() {
  return <GameClient />;
}
