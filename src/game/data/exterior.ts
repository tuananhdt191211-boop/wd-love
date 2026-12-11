import type { ExteriorItemDef, ExteriorSlot, ExteriorState, FloorTileDef } from "./types";

export const EXTERIOR_SLOTS: readonly ExteriorSlot[] = ["roof", "wall", "sign", "door", "awning", "light"];

export const EXTERIOR_SLOT_LABEL: Record<ExteriorSlot, string> = {
  roof: "Mái nhà",
  wall: "Tường ngoài",
  sign: "Bảng hiệu",
  door: "Cửa chính",
  awning: "Mái hiên & Cửa sổ",
  light: "Đèn & Phố",
};

const EXT_LIST: ExteriorItemDef[] = [
  { id: "roof_tile_red", slot: "roof", name: "Mái ngói âm dương", description: "Ngói đất nung đỏ ấm kiểu phố cổ.", price: 0, unlockLevel: 1, colors: { main: "#c2410c", top: "#ea580c", accent: "#fef3c7" }, decorBonus: 2 },
  { id: "roof_balcony_wood", slot: "roof", name: "Mái bằng lan can gỗ", description: "Sân thượng có lan can con tiện cổ điển.", price: 260, unlockLevel: 2, colors: { main: "#92400e", top: "#fde68a", accent: "#78350f" }, decorBonus: 5 },
  { id: "roof_tile_moss", slot: "roof", name: "Mái ngói xanh rêu", description: "Mái ngói cổ màu xanh ngọc trầm lắng.", price: 420, unlockLevel: 4, colors: { main: "#115e59", top: "#0f766e", accent: "#d9f99d" }, decorBonus: 7 },
  { id: "roof_terrace_lights", slot: "roof", name: "Sân thượng đèn dây", description: "Lan can sáng đèn vàng lung linh phố đêm.", price: 680, unlockLevel: 6, colors: { main: "#78350f", top: "#f59e0b", accent: "#fef08a" }, decorBonus: 10 },
  { id: "wall_old_yellow", slot: "wall", name: "Tường vàng phố cổ", description: "Tường vôi vàng nắng kèm phào chỉ kem.", price: 0, unlockLevel: 1, colors: { main: "#f5d07a", top: "#fef3c7", accent: "#a16207" }, decorBonus: 2 },
  { id: "wall_brick_vintage", slot: "wall", name: "Tường gạch mộc", description: "Gạch nung đỏ lộ thiên phong cách bistro.", price: 220, unlockLevel: 2, colors: { main: "#b45309", top: "#d97706", accent: "#78350f" }, decorBonus: 4 },
  { id: "wall_wood_jp", slot: "wall", name: "Tường gỗ ấm Nhật", description: "Ốp nan gỗ trầm thanh lịch.", price: 360, unlockLevel: 4, colors: { main: "#7c4a1e", top: "#d6b27c", accent: "#3f2e21" }, decorBonus: 6 },
  { id: "wall_cream_classic", slot: "wall", name: "Tường kem tân cổ điển", description: "Tường kem sáng kèm cột phào đá.", price: 480, unlockLevel: 5, colors: { main: "#f5f0e6", top: "#ffffff", accent: "#b08a4b" }, decorBonus: 8 },
  { id: "sign_wood_bulb", slot: "sign", name: "Bảng gỗ viền đèn tròn", description: "Biển gỗ tên quán có dàn bóng đèn vàng.", price: 0, unlockLevel: 1, colors: { main: "#7c2d12", top: "#fef3c7", accent: "#facc15" }, decorBonus: 2 },
  { id: "sign_lantern_hoian", slot: "sign", name: "Bảng đèn lồng Hội An", description: "Biển sơn mài đỏ kèm hai đèn lồng hai bên.", price: 240, unlockLevel: 2, colors: { main: "#991b1b", top: "#fef08a", accent: "#f59e0b" }, decorBonus: 5 },
  { id: "sign_iron_corner", slot: "sign", name: "Bảng sắt nghệ thuật", description: "Khung sắt uốn màu xanh đậm phong cách Âu.", price: 380, unlockLevel: 4, colors: { main: "#1e293b", top: "#e2e8f0", accent: "#facc15" }, decorBonus: 7 },
  { id: "sign_neon_night", slot: "sign", name: "Bảng hiệu neon phố đêm", description: "Biển phát sáng hồng cam nổi bật ban đêm.", price: 560, unlockLevel: 5, colors: { main: "#3b0764", top: "#f472b6", accent: "#38bdf8" }, decorBonus: 9 },
  { id: "door_wood_double", slot: "door", name: "Cửa gỗ 2 cánh", description: "Cửa gỗ lá sách truyền thống mở rộng.", price: 0, unlockLevel: 1, colors: { main: "#78350f", top: "#b45309", accent: "#fde68a" }, decorBonus: 2 },
  { id: "door_arch_vintage", slot: "door", name: "Cửa vòm phố cổ", description: "Cổng vòm xây viền đá sang trọng.", price: 250, unlockLevel: 2, colors: { main: "#d6c4a5", top: "#92400e", accent: "#f59e0b" }, decorBonus: 5 },
  { id: "door_glass_modern", slot: "door", name: "Cửa kính khung đen", description: "Kính lớn nhìn xuyên vào không gian quán.", price: 380, unlockLevel: 4, colors: { main: "#1f2937", top: "#bae6fd", accent: "#f8fafc" }, decorBonus: 7 },
  { id: "awning_green_stripe", slot: "awning", name: "Mái hiên sọc xanh", description: "Bạt sọc xanh trắng kèm cửa chớp gỗ.", price: 0, unlockLevel: 1, colors: { main: "#15803d", top: "#ffffff", accent: "#166534" }, decorBonus: 2 },
  { id: "awning_red_cream", slot: "awning", name: "Mái hiên sọc đỏ kem", description: "Sọc đỏ ấm nổi bật như tiệm bánh phố Tây.", price: 200, unlockLevel: 2, colors: { main: "#dc2626", top: "#fff7ed", accent: "#991b1b" }, decorBonus: 4 },
  { id: "awning_noren_jp", slot: "awning", name: "Rèm Noren Nhật", description: "Rèm vải chàm chia vạt tinh tế.", price: 340, unlockLevel: 3, colors: { main: "#1e3a8a", top: "#e0f2fe", accent: "#172554" }, decorBonus: 6 },
  { id: "awning_glass_brass", slot: "awning", name: "Mái kính khung đồng", description: "Mái che kính sang trọng viền đồng cổ.", price: 520, unlockLevel: 5, colors: { main: "#a16207", top: "#e0f2fe", accent: "#fde047" }, decorBonus: 8 },
  { id: "light_brass_lantern", slot: "light", name: "Đèn đồng & dây đèn lồng", description: "Đèn tường ánh vàng kèm đèn lồng treo hiên.", price: 0, unlockLevel: 1, colors: { main: "#b45309", top: "#ef4444", accent: "#fde047" }, decorBonus: 2 },
  { id: "light_bougainvillea", slot: "light", name: "Giàn hoa giấy leo cột", description: "Hoa giấy hồng rực leo dọc mặt tiền quán.", price: 280, unlockLevel: 2, colors: { main: "#15803d", top: "#ec4899", accent: "#fbcfe8" }, decorBonus: 6 },
  { id: "light_street_menu", slot: "light", name: "Đèn phố cổ & bảng menu", description: "Cột đèn đường vàng ấm và bảng phấn vỉa hè.", price: 420, unlockLevel: 4, colors: { main: "#1f2937", top: "#fef08a", accent: "#b45309" }, decorBonus: 8 },
];

export const EXTERIOR_ITEMS: Record<string, ExteriorItemDef> = Object.fromEntries(EXT_LIST.map((x) => [x.id, x]));
export const EXTERIOR_LIST: readonly ExteriorItemDef[] = EXT_LIST;

export const DEFAULT_EXTERIOR_IDS: Record<ExteriorSlot, string> = {
  roof: "roof_tile_red",
  wall: "wall_old_yellow",
  sign: "sign_wood_bulb",
  door: "door_wood_double",
  awning: "awning_green_stripe",
  light: "light_brass_lantern",
};

export const DEFAULT_EXTERIOR: ExteriorState = {
  roofId: DEFAULT_EXTERIOR_IDS.roof,
  wallId: DEFAULT_EXTERIOR_IDS.wall,
  signId: DEFAULT_EXTERIOR_IDS.sign,
  doorId: DEFAULT_EXTERIOR_IDS.door,
  awningId: DEFAULT_EXTERIOR_IDS.awning,
  lightId: DEFAULT_EXTERIOR_IDS.light,
  owned: Object.values(DEFAULT_EXTERIOR_IDS),
};

export function exteriorSlotKey(slot: ExteriorSlot): keyof Omit<ExteriorState, "owned"> {
  switch (slot) {
    case "roof": return "roofId";
    case "wall": return "wallId";
    case "sign": return "signId";
    case "door": return "doorId";
    case "awning": return "awningId";
    case "light": return "lightId";
  }
}

export function normalizeExterior(v: unknown): ExteriorState {
  const o = (v && typeof v === "object" && !Array.isArray(v) ? v : {}) as Record<string, unknown>;
  const pick = (slot: ExteriorSlot, k: string) => {
    const id = typeof o[k] === "string" ? o[k] : "";
    return EXTERIOR_ITEMS[id]?.slot === slot ? id : DEFAULT_EXTERIOR_IDS[slot];
  };
  const roofId = pick("roof", "roofId");
  const wallId = pick("wall", "wallId");
  const signId = pick("sign", "signId");
  const doorId = pick("door", "doorId");
  const awningId = pick("awning", "awningId");
  const lightId = pick("light", "lightId");
  const ownedSet = new Set<string>([...Object.values(DEFAULT_EXTERIOR_IDS), roofId, wallId, signId, doorId, awningId, lightId]);
  if (Array.isArray(o.owned)) {
    for (const id of o.owned) if (typeof id === "string" && EXTERIOR_ITEMS[id]) ownedSet.add(id);
  }
  return { roofId, wallId, signId, doorId, awningId, lightId, owned: [...ownedSet] };
}

export function exteriorDecorBonus(ext: ExteriorState): number {
  return [ext.roofId, ext.wallId, ext.signId, ext.doorId, ext.awningId, ext.lightId].reduce(
    (s, id) => s + (EXTERIOR_ITEMS[id]?.decorBonus ?? 0),
    0,
  );
}

const TILE_LIST: FloorTileDef[] = [
  { id: "tile_vintage_flower", name: "Gạch bông phố cổ", description: "Hoa văn gạch bông ấm dịu, không rối mắt.", price: 8, unlockLevel: 1, pattern: "flower", colors: { a: "#f6efe2", b: "#d8c7a8", line: "#8da79a" }, walkable: true },
  { id: "tile_wood_warm", name: "Sàn gỗ ấm", description: "Ván gỗ mật ong cho khu ăn ấm cúng hoặc tầng 2.", price: 10, unlockLevel: 1, pattern: "plank", colors: { a: "#d8a974", b: "#c8965f", line: "#9a6b3d" }, walkable: true },
  { id: "tile_checker_bw", name: "Caro bếp đen trắng", description: "Lát riêng khu bếp hoặc quầy đồ uống.", price: 8, unlockLevel: 1, pattern: "checker", colors: { a: "#fafaf9", b: "#3f3a36", line: "#78716c" }, walkable: true },
  { id: "tile_marble_cream", name: "Đá cẩm thạch kem", description: "Gạch đá sáng sang trọng cho khu sảnh.", price: 15, unlockLevel: 2, pattern: "marble", colors: { a: "#faf7f2", b: "#ece3d5", line: "#d6cbb8" }, walkable: true },
  { id: "tile_terracotta", name: "Gạch tàu đỏ ấm", description: "Gạch đất nung lát sân hoặc khu ăn bình dân.", price: 12, unlockLevel: 2, pattern: "terracotta", colors: { a: "#d97b54", b: "#c86843", line: "#9a472a" }, walkable: true },
  { id: "tile_carpet_red", name: "Thảm đỏ VIP", description: "Thảm nhung viền vàng cho khu bàn VIP.", price: 20, unlockLevel: 3, pattern: "carpet", colors: { a: "#b91c1c", b: "#991b1b", line: "#facc15" }, walkable: true },
  { id: "tile_star_blue", name: "Gạch sao hoàng gia", description: "Gạch xanh dương in sao vàng nổi bật.", price: 22, unlockLevel: 4, pattern: "star", colors: { a: "#1d4ed8", b: "#facc15", line: "#1e3a8a" }, walkable: true },
  { id: "tile_water_pond", name: "Tiểu cảnh hồ nước", description: "Ô mặt nước trang trí có gợn sóng (chắn lối đi).", price: 30, unlockLevel: 3, pattern: "water", colors: { a: "#0284c7", b: "#38bdf8", line: "#0369a1" }, walkable: false },
];

export const FLOOR_TILES: Record<string, FloorTileDef> = Object.fromEntries(TILE_LIST.map((t) => [t.id, t]));
export const FLOOR_TILE_LIST: readonly FloorTileDef[] = TILE_LIST;

const TILE_COORD_RE = /^(d{1,2}),(d{1,2})$/;

export function parseFloorTiles(v: unknown, gridSize?: number): Record<string, string> {
  const out: Record<string, string> = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  for (const [k, id] of Object.entries(v as Record<string, unknown>)) {
    if (typeof id !== "string" || !FLOOR_TILES[id]) continue;
    const m = TILE_COORD_RE.exec(k);
    if (!m) continue;
    const gx = Number(m[1]);
    const gy = Number(m[2]);
    if (gridSize !== undefined && (gx < 0 || gy < 0 || gx >= gridSize || gy >= gridSize)) continue;
    out[`${gx},${gy}`] = id;
  }
  return out;
}

export const FLOOR2_UNLOCK = { minLevel: 5, coins: 3500 } as const;
