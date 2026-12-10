import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { degrees, PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import { formatDateTimeVN, formatDateVN, formatVnd, paymentNote, readItems, subtotalOf, vndInWords } from "./contracts";
import { SITE_NAME } from "./site";
import { bankName, vietQrPayload } from "./vietqr";

/**
 * File PDF A4 của hợp đồng (pdf-lib, chạy thuần Node, không cần trình duyệt). Font Be Vietnam Pro (OFL, trong
 * src/assets/fonts) nhúng dạng subset để chữ tiếng Việt có dấu hiển thị đúng ở mọi máy và khi in.
 */

export type PdfContract = {
  number: string;
  status: "DRAFT" | "SENT" | "SIGNED" | "CANCELLED";
  title: string;
  clientName: string;
  clientPhone: string | null;
  clientEmail: string | null;
  clientAddress: string | null;
  workDateText: string | null;
  location: string | null;
  items: unknown;
  discountVnd: number;
  totalVnd: number;
  terms: string;
  createdAt: Date;
  signedName: string | null;
  signedAt: Date | null;
  signature: string | null;
  payments: { label: string; amountVnd: number; dueDate: Date | null; paidAt: Date | null }[];
};
export type PdfParty = {
  displayName: string;
  roleLabel: string;
  phone: string | null;
  address: string | null;
  bankBin: string | null;
  bankAccountNo: string | null;
  bankAccountName: string | null;
};

const FONT_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), "src/assets/fonts");
let fontCache: Promise<[Buffer, Buffer]> | null = null;
const loadFonts = () => (fontCache ??= Promise.all([readFile(path.join(FONT_DIR, "BeVietnamPro-Regular.ttf")), readFile(path.join(FONT_DIR, "BeVietnamPro-Bold.ttf"))]));

const W = 595.28;
const H = 841.89;
const M = 50;
const INK = rgb(0.11, 0.1, 0.09);
const MUTED = rgb(0.45, 0.43, 0.41);
const ROSE = rgb(0.88, 0.11, 0.28);
const LINE = rgb(0.86, 0.84, 0.82);
const SOFT = rgb(0.97, 0.96, 0.95);
const GREEN = rgb(0.02, 0.47, 0.34);

/** Bỏ emoji / ký tự font không có (tránh ô vuông trong PDF) */
const clean = (s: string) => s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{20E3}]/gu, "").replace(/\t/g, "  ");

function wrap(text: string, font: PDFFont, size: number, max: number): string[] {
  const out: string[] = [];
  for (const para of clean(text).split(/\r?\n/)) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    let line = "";
    for (const word of para.split(/ +/)) {
      const test = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(test, size) <= max) {
        line = test;
        continue;
      }
      if (line) out.push(line);
      // Từ quá dài (link…): cắt theo ký tự
      let w = word;
      while (font.widthOfTextAtSize(w, size) > max) {
        let i = w.length;
        while (i > 1 && font.widthOfTextAtSize(w.slice(0, i), size) > max) i--;
        out.push(w.slice(0, i));
        w = w.slice(i);
      }
      line = w;
    }
    out.push(line);
  }
  return out;
}

export async function contractPdf(c: PdfContract, party: PdfParty): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const [reg, bold] = await loadFonts();
  const R = await doc.embedFont(reg, { subset: true });
  const B = await doc.embedFont(bold, { subset: true });
  doc.setTitle(clean(`${c.title} - số ${c.number}`));
  doc.setAuthor(clean(party.displayName));
  doc.setCreator(SITE_NAME);
  doc.setProducer(SITE_NAME);

  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;
  const width = W - 2 * M;

  const newPage = () => {
    page = doc.addPage([W, H]);
    y = H - M;
  };
  const ensure = (h: number) => {
    if (y - h < M + 20) newPage();
  };
  const text = (s: string, x: number, yy: number, o: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb> } = {}) =>
    page.drawText(clean(s), { x, y: yy, font: o.font ?? R, size: o.size ?? 10, color: o.color ?? INK });
  const right = (s: string, xr: number, yy: number, o: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb> } = {}) => {
    const f = o.font ?? R;
    const sz = o.size ?? 10;
    text(s, xr - f.widthOfTextAtSize(clean(s), sz), yy, o);
  };
  const center = (s: string, yy: number, o: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb> } = {}) => {
    const f = o.font ?? R;
    const sz = o.size ?? 10;
    text(s, (W - f.widthOfTextAtSize(clean(s), sz)) / 2, yy, o);
  };
  /** Đoạn văn tự xuống dòng, tự sang trang */
  const para = (s: string, o: { font?: PDFFont; size?: number; color?: ReturnType<typeof rgb>; x?: number; w?: number; gap?: number } = {}) => {
    const f = o.font ?? R;
    const sz = o.size ?? 10;
    const lh = sz * 1.45;
    for (const line of wrap(s, f, sz, o.w ?? width)) {
      ensure(lh);
      if (line) text(line, o.x ?? M, y - sz, { font: f, size: sz, color: o.color });
      y -= line ? lh : lh * 0.6;
    }
    y -= o.gap ?? 0;
  };
  const heading = (s: string) => {
    ensure(40);
    y -= 14;
    text(s.toUpperCase(), M, y - 11, { font: B, size: 11 });
    y -= 20;
  };

  // ── Quốc hiệu, tiêu đề
  center("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", y - 10, { font: B, size: 10 });
  y -= 15;
  center("Độc lập – Tự do – Hạnh phúc", y - 10, { size: 10 });
  y -= 18;
  page.drawLine({ start: { x: W / 2 - 60, y }, end: { x: W / 2 + 60, y }, thickness: 0.6, color: INK });
  y -= 28;
  for (const line of wrap(c.title.toUpperCase(), B, 16, width)) {
    center(line, y - 16, { font: B, size: 16 });
    y -= 22;
  }
  center(`Số ${c.number} · lập ngày ${formatDateVN(c.createdAt)}`, y - 10, { size: 10, color: MUTED });
  y -= 30;

  // ── Hai bên
  const colW = (width - 14) / 2;
  const partyLines = (rows: [string, string | null | undefined][]) => rows.filter(([, v]) => v).flatMap(([k, v]) => wrap(`${k}: ${v}`, R, 9.5, colW - 20));
  const a = [
    ...wrap(party.displayName, B, 11, colW - 20),
    ...partyLines([
      ["Nghề", party.roleLabel],
      ["Điện thoại", party.phone],
      ["Địa chỉ", party.address],
      ["Tài khoản", party.bankBin && party.bankAccountNo ? `${party.bankAccountNo} · ${bankName(party.bankBin)}${party.bankAccountName ? ` · ${party.bankAccountName}` : ""}` : null],
    ]),
  ];
  const b = [
    ...wrap(c.clientName, B, 11, colW - 20),
    ...partyLines([
      ["Điện thoại", c.clientPhone],
      ["Email", c.clientEmail],
      ["Địa chỉ", c.clientAddress],
    ]),
  ];
  const nameLinesA = wrap(party.displayName, B, 11, colW - 20).length;
  const nameLinesB = wrap(c.clientName, B, 11, colW - 20).length;
  const boxH = 34 + Math.max(a.length, b.length) * 14;
  ensure(boxH);
  for (const [i, [label, lines, nameLines]] of ([
    ["BÊN A (BÊN CUNG CẤP DỊCH VỤ)", a, nameLinesA],
    ["BÊN B (KHÁCH HÀNG)", b, nameLinesB],
  ] as const).entries()) {
    const x = M + i * (colW + 14);
    page.drawRectangle({ x, y: y - boxH, width: colW, height: boxH, color: SOFT });
    text(label, x + 10, y - 16, { font: B, size: 8.5, color: ROSE });
    lines.forEach((l, j) => text(l, x + 10, y - 32 - j * 14, { font: j < nameLines ? B : R, size: j < nameLines ? 11 : 9.5 }));
  }
  y -= boxH + 12;
  if (c.workDateText) para(`Thời gian thực hiện: ${c.workDateText}`);
  if (c.location) para(`Địa điểm: ${c.location}`);

  // ── Hạng mục
  heading("I. Hạng mục và giá trị hợp đồng");
  const items = readItems(c.items);
  // Mép phải của các cột số
  const cols = { no: M + 4, name: M + 26, qty: M + width - 186, price: M + width - 96, total: M + width - 6 };
  const rowHead = () => {
    page.drawRectangle({ x: M, y: y - 20, width, height: 20, color: SOFT });
    text("STT", cols.no, y - 14, { font: B, size: 8.5, color: MUTED });
    text("Hạng mục", cols.name, y - 14, { font: B, size: 8.5, color: MUTED });
    right("SL", cols.qty, y - 14, { font: B, size: 8.5, color: MUTED });
    right("Đơn giá", cols.price, y - 14, { font: B, size: 8.5, color: MUTED });
    right("Thành tiền", cols.total, y - 14, { font: B, size: 8.5, color: MUTED });
    y -= 20;
  };
  ensure(60);
  rowHead();
  items.forEach((it, i) => {
    const nameLines = wrap(it.name, B, 10, cols.qty - cols.name - 34);
    const detailLines = it.details ? wrap(it.details, R, 8.5, cols.qty - cols.name - 34) : [];
    const h = 10 + nameLines.length * 14 + detailLines.length * 12;
    if (y - h < M + 20) {
      newPage();
      rowHead();
    }
    text(String(i + 1), cols.no + 4, y - 15, { size: 10 });
    nameLines.forEach((l, j) => text(l, cols.name, y - 15 - j * 14, { font: B, size: 10 }));
    detailLines.forEach((l, j) => text(l, cols.name, y - 15 - nameLines.length * 14 - j * 12 + 2, { size: 8.5, color: MUTED }));
    right(String(it.qty), cols.qty, y - 15);
    right(formatVnd(it.priceVnd), cols.price, y - 15);
    right(formatVnd(it.qty * it.priceVnd), cols.total, y - 15, { font: B });
    y -= h;
    page.drawLine({ start: { x: M, y }, end: { x: M + width, y }, thickness: 0.5, color: LINE });
  });
  const sumRow = (label: string, value: string, strong = false) => {
    ensure(20);
    right(label, cols.total - 110, y - 15, { font: strong ? B : R, size: strong ? 11 : 10 });
    right(value, cols.total, y - 15, { font: B, size: strong ? 12 : 10, color: strong ? ROSE : INK });
    y -= strong ? 22 : 18;
  };
  if (c.discountVnd > 0) {
    sumRow("Cộng", formatVnd(subtotalOf(items)));
    sumRow("Giảm giá", `-${formatVnd(c.discountVnd)}`);
  }
  sumRow("Tổng giá trị", formatVnd(c.totalVnd), true);
  para(`Bằng chữ: ${vndInWords(c.totalVnd)}.`, { size: 9.5, color: MUTED });

  // ── Thanh toán
  heading("II. Lịch thanh toán");
  const firstUnpaid = c.payments.findIndex((p) => !p.paidAt);
  c.payments.forEach((p, i) => {
    ensure(34);
    page.drawRectangle({ x: M, y: y - 30, width, height: 30, borderColor: LINE, borderWidth: 0.6 });
    text(`Đợt ${i + 1}: ${p.label}`.slice(0, 90), M + 10, y - 13, { font: B, size: 10 });
    text(p.paidAt ? `Đã thanh toán ngày ${formatDateVN(p.paidAt)}` : p.dueDate ? `Hạn ${formatDateVN(p.dueDate)}` : "Theo thỏa thuận", M + 10, y - 25, { size: 8.5, color: p.paidAt ? GREEN : MUTED });
    right(formatVnd(p.amountVnd), M + width - 10, y - 18, { font: B, size: 10.5 });
    y -= 34;
  });
  if (party.bankBin && party.bankAccountNo && firstUnpaid >= 0 && c.status !== "CANCELLED") {
    const p = c.payments[firstUnpaid];
    const note = paymentNote(c.number, firstUnpaid);
    const png = await QRCode.toBuffer(vietQrPayload(party.bankBin, party.bankAccountNo, note, p.amountVnd), { type: "png", margin: 1, width: 300, errorCorrectionLevel: "M" });
    const img = await doc.embedPng(png);
    ensure(110);
    y -= 6;
    page.drawImage(img, { x: M, y: y - 96, width: 96, height: 96 });
    const tx = M + 110;
    text(`Quét mã để thanh toán đợt ${firstUnpaid + 1}: ${formatVnd(p.amountVnd)}`, tx, y - 16, { font: B, size: 10 });
    text(`Ngân hàng: ${bankName(party.bankBin)}`, tx, y - 34, { size: 9.5 });
    text(`Số tài khoản: ${party.bankAccountNo}${party.bankAccountName ? ` · ${party.bankAccountName}` : ""}`, tx, y - 49, { size: 9.5 });
    text(`Nội dung chuyển khoản: ${note}`, tx, y - 64, { font: B, size: 9.5, color: ROSE });
    text("Các đợt khác: mở link hợp đồng để lấy mã QR.", tx, y - 82, { size: 8.5, color: MUTED });
    y -= 104;
  }

  // ── Điều khoản
  heading("III. Điều khoản");
  for (const block of c.terms.split(/\r?\n/)) para(block, { size: 9.8, gap: 3 });

  // ── Chữ ký
  ensure(150);
  y -= 20;
  const half = width / 2;
  const sigTop = y;
  for (const [i, label] of ["BÊN A", "BÊN B"].entries()) {
    const cx = M + half * i + half / 2;
    text(label, cx - B.widthOfTextAtSize(label, 11) / 2, sigTop - 12, { font: B, size: 11 });
  }
  let sigImg: PDFImage | null = null;
  if (c.signature?.startsWith("data:image/png;base64,")) {
    try {
      sigImg = await doc.embedPng(Buffer.from(c.signature.split(",")[1], "base64"));
    } catch {
      sigImg = null;
    }
  }
  if (sigImg) {
    const s = sigImg.scaleToFit(170, 64);
    page.drawImage(sigImg, { x: M + half + half / 2 - s.width / 2, y: sigTop - 22 - s.height - 4, width: s.width, height: s.height });
  }
  const nameA = clean(party.displayName);
  const nameB = clean(c.signedName ?? c.clientName);
  text(nameA, M + half / 2 - B.widthOfTextAtSize(nameA, 10.5) / 2, sigTop - 108, { font: B, size: 10.5 });
  text(nameB, M + half + half / 2 - B.widthOfTextAtSize(nameB, 10.5) / 2, sigTop - 108, { font: B, size: 10.5 });
  const subA = "Gửi hợp đồng = đồng ý nội dung";
  text(subA, M + half / 2 - R.widthOfTextAtSize(subA, 8) / 2, sigTop - 121, { size: 8, color: MUTED });
  if (c.signedAt) {
    const subB = `Đã ký online lúc ${formatDateTimeVN(c.signedAt)}`;
    text(subB, M + half + half / 2 - R.widthOfTextAtSize(subB, 8) / 2, sigTop - 121, { size: 8, color: GREEN });
  }
  y = sigTop - 130;

  // ── Chân trang + dấu "ĐÃ HỦY"
  const pages = doc.getPages();
  pages.forEach((pg, i) => {
    const foot = clean(`Hợp đồng số ${c.number} · ${party.displayName} · Trang ${i + 1}/${pages.length}`);
    pg.drawText(foot, { x: (W - R.widthOfTextAtSize(foot, 8)) / 2, y: 26, size: 8, font: R, color: MUTED });
    if (c.status === "CANCELLED") {
      pg.drawText("ĐÃ HỦY", { x: W / 2 - 120, y: H / 2 - 30, size: 72, font: B, color: rgb(0.88, 0.11, 0.28), opacity: 0.12, rotate: degrees(30) });
    }
  });
  return doc.save();
}
