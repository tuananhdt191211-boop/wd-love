"use client";

import { Application } from "pixi.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FURNITURE } from "../data/furniture";
import type { DailyReward, FriendsDTO, GameStateDTO, Outfit, PlacedItem, QuizView, StaffRole, TradeView, VisitAction, VisitDTO } from "../data/types";
import { rotNext } from "../engine/iso";
import { firstFreeSpot, placementOk, validateLayout } from "../engine/pathfinding";
import { newUid, starsOf, type Owned } from "../engine/rules";
import { GameRenderer, type RendererCallbacks, type TapInfo } from "../engine/renderer";
import { Simulation, type SimDrain, type SimStatus } from "../engine/simulation";
import { api, errText, fmt, type LiveRes } from "./api";
import { GameSplash } from "./GameSplash";
import { Dock, Hint, Toast, TopHud, VisitBanner, ZoomControls, type DockId } from "./Hud";
import { flyReward } from "./magnet";
import { BuildPanel, BuildToolbar, GiftModal, MenuPanel, StaffPanel, type Draft } from "./panels";
import { PantryPanel, QuizModal, SocialPanel, type QuizResult } from "./social";

type Mode = "play" | "build" | "visit";
type Panel = "menu" | "pantry" | "staff" | "social" | null;
type ToastState = { text: string; tone: "ok" | "err" | "info"; id: number };

interface Hud {
  unsyncedCoins: number;
  unsyncedExp: number;
  status: SimStatus | null;
  piles: { recipeId: string; left: number }[];
  energies: Record<string, number>;
  now: number;
}

const EMPTY_HUD: Hud = { unsyncedCoins: 0, unsyncedExp: 0, status: null, piles: [], energies: {}, now: 0 };
const SYNC_MS = 10_000;

/**
 * Màn chơi: khởi tạo PixiJS (an toàn với Strict Mode), tải trạng thái quán, chạy mô phỏng,
 * gửi kết quả theo lô mỗi 10 giây, và các bảng điều khiển (thực đơn, kho & chợ, trang trí, nhân viên, hàng xóm),
 * hộp quà, đố vui và chế độ ghé quán bạn.
 */
export default function GameClient() {
  const hostRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<GameRenderer | null>(null);
  const simRef = useRef<Simulation | null>(null);
  const offsetRef = useRef(0);
  const syncingRef = useRef(false);
  const handlers = useRef<RendererCallbacks>({ onTap: () => {} });
  const gameRef = useRef<GameStateDTO | null>(null);
  const modeRef = useRef<Mode>("play");

  const [pixiReady, setPixiReady] = useState(false);
  const [pixiError, setPixiError] = useState<string | null>(null);
  const [game, setGame] = useState<GameStateDTO | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sceneKey, setSceneKey] = useState(0);
  const [mode, setMode] = useState<Mode>("play");
  const [panel, setPanel] = useState<Panel>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [visit, setVisit] = useState<VisitDTO | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [gift, setGift] = useState<DailyReward | null>(null);
  const [friends, setFriends] = useState<FriendsDTO | null>(null);
  const [trades, setTrades] = useState<TradeView[] | null>(null);
  const [quiz, setQuiz] = useState<{ question: QuizView | null; result: QuizResult | null } | null>(null);
  const [hud, setHud] = useState<Hud>(EMPTY_HUD);
  const [coinBump, setCoinBump] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const clock = useCallback(() => Date.now() + offsetRef.current, []);
  const say = useCallback((text: string, tone: ToastState["tone"] = "info") => setToast({ text, tone, id: Date.now() }), []);
  /** Cho đồng xu / EXP bay vào HUD; viên vàng nảy lên khi đồng đầu tiên chạm tới */
  const magnet = useCallback((kind: "coin" | "exp", x: number, y: number, count = 1) => {
    const root = rootRef.current;
    if (!root) return;
    for (let i = 0; i < count; i++) flyReward(root, kind, { x, y }, kind === "coin" && i === 0 ? () => setCoinBump((n) => n + 1) : undefined, i * 70);
  }, []);

  useEffect(() => {
    gameRef.current = game;
  }, [game]);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  /* ───────── PixiJS: init/destroy an toàn khi React 19 Strict Mode mount 2 lần ───────── */
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let ready = false;
    const app = new Application();
    app
      .init({ resizeTo: host, backgroundAlpha: 0, antialias: true, autoDensity: true, resolution: Math.min(window.devicePixelRatio || 1, 2) })
      .then(() => {
        ready = true;
        // Unmount trước khi init xong: đợi init xong rồi mới destroy
        if (cancelled) {
          app.destroy(true, { children: true });
          return;
        }
        host.appendChild(app.canvas);
        rendererRef.current = new GameRenderer(app, {
          onTap: (t) => handlers.current.onTap(t),
          onDragStart: (t) => handlers.current.onDragStart?.(t) ?? false,
          onDragMove: (c) => handlers.current.onDragMove?.(c),
          onDragEnd: (c) => handlers.current.onDragEnd?.(c),
          onReward: (kind, x, y) => handlers.current.onReward?.(kind, x, y),
        });
        setPixiReady(true);
      })
      .catch(() => {
        if (!cancelled) setPixiError("Trình duyệt này chưa hỗ trợ đồ hoạ WebGL. Thử Chrome hoặc Safari bản mới.");
      });
    const ro = new ResizeObserver(() => rendererRef.current?.fit());
    ro.observe(host);
    return () => {
      cancelled = true;
      ro.disconnect();
      rendererRef.current?.dispose();
      rendererRef.current = null;
      simRef.current = null;
      if (ready) app.destroy(true, { children: true });
    };
  }, []);

  /* ───────── Tải trạng thái ───────── */
  useEffect(() => {
    let alive = true;
    api<GameStateDTO>("state").then(
      (s) => {
        if (!alive) return;
        offsetRef.current = s.now - Date.now();
        gameRef.current = s;
        setGame(s);
        setSceneKey((k) => k + 1);
        if (s.offline) say(`Lúc bạn vắng ${s.offline.minutes} phút, quán bán ${s.offline.served} suất: +${fmt(s.offline.coins)} vàng, +${s.offline.exp} EXP`, "ok");
      },
      (e: unknown) => alive && setLoadError(errText(e)),
    );
    return () => {
      alive = false;
    };
  }, [say]);

  /** Áp dữ liệu mới từ server vào React và mô phỏng (không dựng lại cảnh trừ khi layout đổi) */
  const applyLive = useCallback((res: LiveRes) => {
    offsetRef.current = res.now - Date.now();
    const prev = gameRef.current;
    const sim = simRef.current;
    if (sim && !sim.readOnly) {
      sim.setSlots(res.cookSlots);
      sim.setStaff(res.staff);
      sim.popularity = res.restaurant.popularity;
      sim.mastery = { ...res.restaurant.dishMastery };
      sim.setMenu(res.restaurant.menuIds);
    }
    const r = res.restaurant;
    const sceneChanged =
      !prev ||
      prev.restaurant.gridSize !== r.gridSize ||
      prev.restaurant.wallTheme !== r.wallTheme ||
      prev.restaurant.floorTheme !== r.floorTheme ||
      prev.restaurant.name !== r.name ||
      starsOf(prev.restaurant.popularity) !== starsOf(r.popularity) ||
      JSON.stringify(prev.restaurant.layout) !== JSON.stringify(r.layout);
    const next = prev ? { ...prev, restaurant: r, cookSlots: res.cookSlots, staff: res.staff } : prev;
    gameRef.current = next;
    setGame(next);
    if (sceneChanged && modeRef.current === "play") setSceneKey((k) => k + 1);
  }, []);

  /* ───────── Đồng bộ theo lô ───────── */
  const flush = useCallback(async () => {
    const sim = simRef.current;
    if (!sim || sim.readOnly || !sim.hasPending() || syncingRef.current) return;
    syncingRef.current = true;
    const d: SimDrain = sim.drain();
    try {
      const res = await api<LiveRes & { levelUp: boolean }>("sync", d);
      applyLive(res);
      if (res.levelUp) say(`Lên cấp ${res.restaurant.level}! Xem món, đồ và sàn mới mở khoá.`, "ok");
    } catch {
      if (simRef.current === sim) sim.restore(d);
    } finally {
      syncingRef.current = false;
    }
  }, [applyLive, say]);

  useEffect(() => {
    const t = window.setInterval(() => void flush(), SYNC_MS);
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
    };
  }, [flush]);

  /* ───────── HUD đọc mô phỏng 2–3 lần/giây ───────── */
  useEffect(() => {
    const t = window.setInterval(() => {
      const sim = simRef.current;
      setHud({
        unsyncedCoins: sim && !sim.readOnly ? sim.unsyncedCoins : 0,
        unsyncedExp: sim && !sim.readOnly ? sim.unsyncedExp : 0,
        status: sim && !sim.readOnly ? sim.status() : null,
        piles: sim && !sim.readOnly ? sim.pileList() : [],
        energies: sim ? Object.fromEntries(sim.staff.map((s) => [s.id, s.energy])) : {},
        now: Date.now() + offsetRef.current,
      });
    }, 400);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(t);
  }, [toast]);

  /* ───────── Đầu bếp bưng món ra quầy (gọi từ mô phỏng) ───────── */
  const collect = useCallback(
    async (stoveUid: string) => {
      try {
        applyLive(await api<LiveRes>("collect", { stoveUid }));
        return true;
      } catch (e) {
        say(errText(e), "err");
        return false;
      }
    },
    [applyLive, say],
  );

  /* ───────── Dựng cảnh theo chế độ ───────── */
  useEffect(() => {
    const r = rendererRef.current;
    if (!pixiReady || !r) return;
    r.setClock(clock);
    if (mode === "visit" && visit) {
      r.setHints(false);
      r.setScene({ ...visit.restaurant, stars: starsOf(visit.restaurant.popularity), litter: !visit.swept }, true);
      const sim = new Simulation({
        gridSize: visit.restaurant.gridSize,
        layout: visit.restaurant.layout,
        menuIds: visit.restaurant.menuIds,
        popularity: visit.restaurant.popularity,
        mastery: visit.restaurant.dishMastery,
        slots: visit.cookSlots,
        staff: visit.staff,
        clock,
        readOnly: true,
      });
      simRef.current = sim;
      r.setSim(sim);
      r.setBuild(null);
      return;
    }
    const g = gameRef.current;
    if (!g) return;
    if (mode === "build" && draft) {
      r.setHints(false);
      const layout = draft.dragging ? draft.layout.filter((i) => i.uid !== draft.dragging) : draft.layout;
      r.setScene({
        gridSize: g.restaurant.gridSize,
        layout,
        wallTheme: draft.wallTheme,
        floorTheme: draft.floorTheme,
        name: g.restaurant.name,
        stars: starsOf(g.restaurant.popularity),
        litter: false,
      });
      if (simRef.current) {
        simRef.current = null;
        r.setSim(null);
      }
      r.setBuild({
        selectedUid: draft.selected,
        ghost: draft.ghost,
        ghostValid: draft.ghost ? placementOk(g.restaurant.gridSize, draft.layout, draft.ghost) : false,
      });
      return;
    }
    if (mode !== "play") return;
    const old = simRef.current;
    const carry = old && !old.readOnly ? old.drain() : null;
    r.setHints(true);
    r.setBuild(null);
    r.setScene({ ...g.restaurant, stars: starsOf(g.restaurant.popularity), litter: !g.swept });
    const sim = new Simulation({
      gridSize: g.restaurant.gridSize,
      layout: g.restaurant.layout,
      menuIds: g.restaurant.menuIds,
      popularity: g.restaurant.popularity,
      mastery: g.restaurant.dishMastery,
      slots: g.cookSlots,
      staff: g.staff,
      clock,
      collect,
    });
    if (carry) {
      sim.restore(carry);
      sim.setSlots(g.cookSlots);
    }
    simRef.current = sim;
    r.setSim(sim);
  }, [pixiReady, sceneKey, mode, visit, draft, clock, collect]);

  /* ───────── Thao tác ───────── */

  const run = useCallback(
    async <T,>(fn: () => Promise<T>, ok?: (v: T) => string | null) => {
      setBusy(true);
      try {
        const v = await fn();
        const msg = ok?.(v);
        if (msg) say(msg, "ok");
        return v;
      } catch (e) {
        say(errText(e), "err");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [say],
  );

  const cook = (stoveUid: string, recipeId: string) =>
    run(
      () => api<LiveRes>("cook", { stoveUid, recipeId }),
      (res) => {
        applyLive(res);
        setPanel(null);
        return "Đã bắt đầu nấu";
      },
    );

  const manualCollect = (stoveUid: string) => run(() => collect(stoveUid).then((ok) => (ok ? "Đã bưng món ra quầy" : null)), (m) => m);

  const discard = (recipeId: string) => run(() => api<LiveRes>("collect", { discard: recipeId }), (res) => (applyLive(res), "Đã dọn món khỏi quầy"));

  const saveMenu = (menuIds: string[]) =>
    run(
      () => api<LiveRes>("layout", { menuIds }),
      (res) => (applyLive(res), "Đã lưu thực đơn"),
    );

  const saveName = (name: string) => run(() => api<LiveRes>("layout", { name }), (res) => (applyLive(res), "Đã đổi tên quán"));

  const staffAction = async (body: Record<string, unknown>, msg: string) => {
    await flush();
    await run(() => api<LiveRes>("staff", body), (res) => (applyLive(res), msg));
  };

  const claimDaily = () =>
    run(
      () => api<LiveRes & { reward: DailyReward }>("daily", { action: "gift" }),
      (res) => {
        applyLive(res);
        setGame((g) => (g ? { ...g, canClaimDaily: false } : g));
        setGift(res.reward);
        return null;
      },
    );

  /* ───────── Đố vui ───────── */
  const openQuiz = () => {
    setQuiz({ question: null, result: null });
    void api<{ question: QuizView }>("daily", { action: "quiz" }).then(
      (res) => setQuiz({ question: res.question, result: null }),
      (e: unknown) => {
        setQuiz(null);
        say(errText(e), "err");
      },
    );
  };

  const answerQuiz = (choice: number) => {
    const q = quiz?.question;
    if (!q) return;
    void run(
      () => api<LiveRes & { correct: boolean; answer: number; reward: DailyReward; levelUp: boolean; quizLeft: number }>("daily", { action: "answer", qid: q.id, choice }),
      (res) => {
        applyLive(res);
        setGame((g) => (g ? { ...g, quizLeft: res.quizLeft } : g));
        setQuiz({ question: q, result: { correct: res.correct, answer: res.answer, choice, reward: res.reward, quizLeft: res.quizLeft } });
        return res.levelUp ? `Lên cấp ${res.restaurant.level}!` : null;
      },
    );
  };

  /* ───────── Bạn bè, chợ ───────── */
  const loadFriends = useCallback(() => {
    void api<FriendsDTO>("ban-be").then(setFriends, (e: unknown) => say(errText(e), "err"));
  }, [say]);

  const friendAction = (action: "request" | "accept" | "remove", userId: string) =>
    run(
      () => api<FriendsDTO>("ban-be", { action, userId }),
      (res) => {
        setFriends(res);
        return action === "request" ? "Đã gửi lời mời kết bạn" : action === "accept" ? "Đã thành bạn bè" : null;
      },
    );

  const loadTrades = useCallback(() => {
    void api<{ trades: TradeView[] }>("cho").then(
      (r) => setTrades(r.trades),
      (e: unknown) => say(errText(e), "err"),
    );
  }, [say]);

  const market = (body: Record<string, unknown>, msg: string) =>
    run(
      () => api<LiveRes & { trades: TradeView[] }>("cho", body),
      (res) => {
        applyLive(res);
        setTrades(res.trades);
        return msg;
      },
    );

  /* ───────── Ghé quán ───────── */
  const visitNeighbor = async (id: string) => {
    await flush();
    await run(
      () => api<VisitDTO>(`tham/${id}`),
      (v) => {
        offsetRef.current = v.now - Date.now();
        setVisit(v);
        setMode("visit");
        setPanel(null);
        return null;
      },
    );
  };

  const goHome = () => {
    setVisit(null);
    setMode("play");
    setSceneKey((k) => k + 1);
  };

  const visitAction = (action: VisitAction, el?: HTMLElement) => {
    if (!visit) return;
    const root = rootRef.current;
    const from = el && root ? (() => {
      const a = el.getBoundingClientRect();
      const b = root.getBoundingClientRect();
      return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 };
    })() : null;
    void run(
      () => api<LiveRes & { message: string; doneToday: VisitAction[] }>(`tham/${visit.restaurant.id}`, { action }),
      (res) => {
        applyLive(res);
        // Quét xong thì vỉa hè quán bạn sạch rác ngay
        setVisit((v) => (v ? { ...v, doneToday: res.doneToday, swept: v.swept || action === "SWEEP" } : v));
        setFriends(null);
        if (from) magnet(action === "EAT" ? "exp" : "coin", from.x, from.y, action === "EAT" ? 3 : 6);
        return res.message;
      },
    );
  };

  const addVisitFriend = () => {
    if (!visit) return;
    void friendAction("request", visit.hostUserId).then((res) => {
      if (res) setVisit((v) => (v ? { ...v, isFriend: res.friends.some((f) => f.userId === v.hostUserId) } : v));
    });
  };

  /* ───────── Trang trí ───────── */

  const prevOwned: Owned | null = useMemo(
    () => (game ? { layout: game.restaurant.layout, inventory: game.restaurant.inventory, wallTheme: game.restaurant.wallTheme, floorTheme: game.restaurant.floorTheme } : null),
    [game],
  );

  const enterBuild = async () => {
    await flush();
    const g = gameRef.current;
    if (!g) return;
    setDraft({
      layout: g.restaurant.layout.map((i) => ({ ...i })),
      inventory: g.restaurant.inventory.map((i) => ({ ...i })),
      wallTheme: g.restaurant.wallTheme,
      floorTheme: g.restaurant.floorTheme,
      selected: null,
      ghost: null,
      dragging: null,
    });
    setPanel(null);
    setMode("build");
  };

  const leaveBuild = () => {
    setDraft(null);
    setMode("play");
    setSceneKey((k) => k + 1);
  };

  const gridSize = game?.restaurant.gridSize ?? 8;
  const buildErrors = useMemo(() => (draft ? validateLayout(gridSize, draft.layout).errors : []), [draft, gridSize]);

  const saveBuild = () => {
    if (!draft) return;
    void run(
      () => api<LiveRes & { cost: { buy: number; refund: number; themes: number } }>("layout", { layout: draft.layout, inventory: draft.inventory, wallTheme: draft.wallTheme, floorTheme: draft.floorTheme }),
      (res) => {
        applyLive(res);
        setDraft(null);
        setMode("play");
        setSceneKey((k) => k + 1);
        return "Đã lưu quán";
      },
    );
  };

  const placeNew = (item: PlacedItem) => {
    setDraft((d) => {
      if (!d) return d;
      const spot = firstFreeSpot(gridSize, d.layout, item);
      if (!spot) {
        say("Sàn hết chỗ, đã cất vào kho", "info");
        return { ...d, inventory: [...d.inventory, { uid: item.uid, itemId: item.itemId }] };
      }
      return { ...d, layout: [...d.layout, spot], selected: spot.uid };
    });
  };

  const buy = (itemId: string) => placeNew({ uid: newUid("n"), itemId, gx: 0, gy: 0, rot: 0 });

  const placeFromInventory = (uid: string) => {
    const it = draft?.inventory.find((i) => i.uid === uid);
    if (!it) return;
    setDraft((d) => (d ? { ...d, inventory: d.inventory.filter((i) => i.uid !== uid) } : d));
    placeNew({ uid, itemId: it.itemId, gx: 0, gy: 0, rot: 0 });
  };

  const rotateSel = () =>
    setDraft((d) => {
      if (!d?.selected) return d;
      const it = d.layout.find((i) => i.uid === d.selected);
      if (!it) return d;
      const next = { ...it, rot: rotNext(it.rot) };
      if (!placementOk(gridSize, d.layout, next)) {
        say("Không đủ chỗ để xoay ở đây", "err");
        return d;
      }
      return { ...d, layout: d.layout.map((i) => (i.uid === it.uid ? next : i)) };
    });

  const storeSel = () =>
    setDraft((d) => {
      const it = d?.layout.find((i) => i.uid === d.selected);
      if (!d || !it) return d;
      return { ...d, layout: d.layout.filter((i) => i.uid !== it.uid), inventory: [...d.inventory, { uid: it.uid, itemId: it.itemId }], selected: null };
    });

  const sellSel = () =>
    setDraft((d) => {
      if (!d?.selected) return d;
      return { ...d, layout: d.layout.filter((i) => i.uid !== d.selected), selected: null };
    });

  /* ───────── Tay chạm vào canvas ───────── */

  useEffect(() => {
    handlers.current = {
      onTap: (t: TapInfo) => {
        if (mode === "build") {
          setDraft((d) => (d ? { ...d, selected: t.itemUid && t.itemUid !== d.selected ? t.itemUid : t.itemUid ? d.selected : null } : d));
          return;
        }
        if (mode !== "play" || !game) return;
        if (t.staffId) {
          setFocus(t.staffId);
          setPanel("staff");
          return;
        }
        const item = t.itemUid ? game.restaurant.layout.find((i) => i.uid === t.itemUid) : null;
        const kind = item ? FURNITURE[item.itemId]?.kind : null;
        if (kind === "stove" || kind === "counter") {
          setFocus(kind === "stove" ? item!.uid : null);
          setPanel("menu");
        }
        if (kind === "rest") {
          setFocus(null);
          setPanel("staff");
          if (!friends) loadFriends();
        }
      },
      onDragStart: (t: TapInfo) => {
        if (mode !== "build" || !draft || !t.itemUid || t.itemUid !== draft.selected) return false;
        const it = draft.layout.find((i) => i.uid === t.itemUid);
        if (!it) return false;
        setDraft((d) => (d ? { ...d, dragging: it.uid, ghost: { ...it } } : d));
        return true;
      },
      onDragMove: (c) =>
        setDraft((d) => {
          if (!d?.dragging || !d.ghost) return d;
          const def = FURNITURE[d.ghost.itemId];
          const gy = def?.kind === "door" ? gridSize - 1 : c.gy;
          if (d.ghost.gx === c.gx && d.ghost.gy === gy) return d;
          return { ...d, ghost: { ...d.ghost, gx: c.gx, gy } };
        }),
      onDragEnd: () =>
        setDraft((d) => {
          if (!d?.dragging) return d;
          const gh = d.ghost;
          const ok = !!gh && placementOk(gridSize, d.layout, gh);
          return { ...d, layout: ok && gh ? d.layout.map((i) => (i.uid === d.dragging ? gh : i)) : d.layout, ghost: null, dragging: null };
        }),
      onReward: (kind, x, y) => {
        if (modeRef.current === "play") magnet(kind, x, y);
      },
    };
  });

  /* ───────── Giao diện ───────── */

  const onDock = (id: DockId) => {
    if (id === "build") {
      if (mode === "build") leaveBuild();
      else void enterBuild();
      return;
    }
    if (mode === "build") return;
    setFocus(null);
    const next = panel === id ? null : id;
    setPanel(next);
    if ((next === "staff" || next === "social") && (!friends || next === "social")) loadFriends();
    if (next === "pantry") loadTrades();
  };

  const hint = useMemo(() => {
    if (!game || mode !== "play" || panel) return null;
    const s = hud.status;
    if (!game.restaurant.menuIds.length) return "Mở Thực đơn & Bếp để chọn món bán hôm nay";
    if (s?.sleeping) return "Có nhân viên ngủ gật: bấm vào người đó để cho ăn hoặc cho nghỉ";
    if (s && s.dirty >= 3) return "Nhiều đĩa bẩn chưa dọn: thuê tạp vụ để ghế đón khách nhanh hơn";
    if (s?.counterFull) return "Quầy đã đầy: món chín đang chờ chỗ trên quầy";
    const cooking = game.cookSlots.some((c) => !c.stoveUid.startsWith("ctr:"));
    if (!cooking && !hud.piles.length) return "Quán chưa có món nên khách chưa vào: bấm vào bếp (dấu +) để nấu";
    if (s?.waitingNoFood) return "Khách đang chờ món chưa có trên quầy";
    return null;
  }, [game, mode, panel, hud]);

  if (loadError)
    return (
      <GameSplash loading={false}>
        <div className="space-y-3">
          <p className="text-sm font-bold text-rose-600">{loadError}</p>
          <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-rose-500 px-5 py-2 text-sm font-black text-white">
            Thử lại
          </button>
        </div>
      </GameSplash>
    );

  const coins = (game?.restaurant.coins ?? 0) + hud.unsyncedCoins;
  const exp = (game?.restaurant.exp ?? 0) + hud.unsyncedExp;
  const staffLive = (game?.staff ?? []).map((s) => ({ ...s, energy: hud.energies[s.id] ?? s.energy }));
  const dockActive = mode === "build" ? "build" : panel;

  return (
    <div ref={rootRef} className="absolute inset-0">
      <div ref={hostRef} className="absolute inset-0 touch-none" />
      {(!game || !pixiReady) && !pixiError && <GameSplash />}
      {pixiError && (
        <GameSplash loading={false}>
          <p className="max-w-xs text-sm font-bold text-rose-600">{pixiError}</p>
        </GameSplash>
      )}
      {game && pixiReady && (
        <>
          {mode === "visit" && visit ? (
            <VisitBanner
              name={visit.restaurant.name}
              owner={visit.owner}
              level={visit.restaurant.level}
              popularity={visit.restaurant.popularity}
              done={visit.doneToday}
              isFriend={visit.isFriend}
              busy={busy}
              onAction={visitAction}
              coins={coins}
              coinBump={coinBump}
              onAddFriend={addVisitFriend}
              onHome={goHome}
            />
          ) : (
            <TopHud
              name={game.restaurant.name}
              exp={exp}
              coins={coins}
              popularity={game.restaurant.popularity}
              canClaimDaily={game.canClaimDaily && mode === "play"}
              quizLeft={mode === "play" ? game.quizLeft : 0}
              editable={mode === "play"}
              busy={busy}
              onRename={(n) => void saveName(n)}
              onDaily={() => void claimDaily()}
              onQuiz={openQuiz}
              coinBump={coinBump}
            />
          )}
          <ZoomControls onIn={() => rendererRef.current?.zoomBy(1.2)} onOut={() => rendererRef.current?.zoomBy(1 / 1.2)} onFit={() => rendererRef.current?.fit()} />
          {mode !== "visit" && !(mode === "build" && draft) && <Dock active={dockActive} onPick={onDock} badge={{ menu: (hud.status?.readyStoves ?? 0) > 0, staff: (hud.status?.sleeping ?? 0) > 0 }} />}
          <Hint text={hint} />

          {mode === "play" && panel === "menu" && (
            <MenuPanel
              key={`menu-${focus ?? ""}`}
              level={game.restaurant.level}
              coins={coins}
              pantry={game.restaurant.ingredients}
              mastery={game.restaurant.dishMastery}
              onGoPantry={() => onDock("pantry")}
              menuIds={game.restaurant.menuIds}
              layout={game.restaurant.layout}
              slots={game.cookSlots}
              piles={hud.piles}
              now={hud.now}
              focusStove={focus}
              busy={busy}
              onClose={() => setPanel(null)}
              onSaveMenu={(ids) => void saveMenu(ids)}
              onCook={(s, r) => void cook(s, r)}
              onCollect={(s) => void manualCollect(s)}
              onDiscard={(r) => void discard(r)}
            />
          )}
          {mode === "play" && panel === "pantry" && (
            <PantryPanel
              pantry={game.restaurant.ingredients}
              coins={coins}
              trades={trades}
              busy={busy}
              onClose={() => setPanel(null)}
              onBuy={(ingredientId, qty) => void market({ action: "buy", ingredientId, qty }, `Đã mua ${qty} phần`)}
              onCreate={(t) => void market({ action: "create", ...t }, "Đã đăng lời rao")}
              onAccept={(tradeId) => void market({ action: "accept", tradeId }, "Đổi thành công")}
              onCancel={(tradeId) => void market({ action: "cancel", tradeId }, "Đã huỷ lời rao, nguyên liệu về kho")}
            />
          )}
          {mode === "play" && panel === "staff" && (
            <StaffPanel
              staff={staffLive}
              level={game.restaurant.level}
              coins={coins}
              friends={friends?.friends ?? null}
              busy={busy}
              focus={focus}
              onClose={() => setPanel(null)}
              onToggle={(id) => void staffAction({ action: "toggle_rest", staffId: id }, "Đã đổi ca")}
              onFeed={(id) => void staffAction({ action: "feed", staffId: id }, "Nhân viên đã no và đầy năng lượng")}
              onFire={(id) => void staffAction({ action: "fire", staffId: id }, "Đã cho nghỉ việc")}
              onRole={(id, role: StaffRole) => void staffAction({ action: "set_role", staffId: id, role }, "Đã đổi vai")}
              onOutfit={(id, outfit: Outfit) => void staffAction({ action: "set_outfit", staffId: id, outfit }, "Đã thay đồng phục")}
              onHire={(role: StaffRole, friendUserId?: string) => void staffAction({ action: "hire", role, ...(friendUserId ? { friendUserId } : {}) }, "Đã thuê người mới")}
              onFindFriends={() => onDock("social")}
            />
          )}
          {mode === "play" && panel === "social" && (
            <SocialPanel data={friends} busy={busy} onClose={() => setPanel(null)} onVisit={(id) => void visitNeighbor(id)} onFriend={(a, id) => void friendAction(a, id)} />
          )}
          {mode === "build" && draft && prevOwned && (
            <BuildPanel
              draft={draft}
              prev={prevOwned}
              level={game.restaurant.level}
              coins={game.restaurant.coins}
              errors={buildErrors}
              busy={busy}
              onBuy={buy}
              onPlace={placeFromInventory}
              onTheme={(kind, id) =>
                setDraft((d) => (d ? { ...d, ...(kind === "floor" ? { floorTheme: id } : kind === "wall" ? { wallTheme: id } : { wallTheme: id, floorTheme: id }) } : d))
              }
              onDeselect={() => setDraft((d) => (d ? { ...d, selected: null } : d))}
              onSave={saveBuild}
              onCancel={leaveBuild}
            />
          )}
          {mode === "build" && draft?.selected && (
            <BuildToolbar
              key={draft.selected}
              draft={draft}
              prev={prevOwned}
              anchor={() => rendererRef.current?.selectedAnchor() ?? null}
              onRotate={rotateSel}
              onStore={storeSel}
              onSell={sellSel}
            />
          )}
          {gift && <GiftModal reward={gift} onClose={() => setGift(null)} />}
          {quiz && <QuizModal question={quiz.question} result={quiz.result} busy={busy} onAnswer={answerQuiz} onNext={openQuiz} onClose={() => setQuiz(null)} />}
        </>
      )}
      {toast && <Toast key={toast.id} text={toast.text} tone={toast.tone} />}
    </div>
  );
}
